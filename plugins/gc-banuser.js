import { phoneOf } from '../src/libraries/lid.js';

let handler = async (m, { conn, args, usedPrefix, command, isAdmin, isOwner, isROwner, isBotAdmin }) => {
  let chat = global.db.data.chats[m.chat]
  chat.bannedUsers = chat.bannedUsers || []

  if (command === 'listban' || command === 'baneados') {
    if (!chat.bannedUsers.length) return m.reply('✅ No hay nadie baneado en este grupo')
    let texto = chat.bannedUsers.map((u, i) => `${i + 1}. @${u.numero}${u.motivo ? ` — ${u.motivo}` : ''}`).join('\n')
    return conn.sendMessage(m.chat, {
      text: `🚫 *Baneados de este grupo*\n\n${texto}\n\nEl owner los libera con *${usedPrefix}unbanuser @usuario*`,
      mentions: chat.bannedUsers.map(u => u.numero + '@s.whatsapp.net')
    }, { quoted: m })
  }

  // Sacar el número de la mención, del citado o escrito
  let quien = m.mentionedJid?.[0] || m.quoted?.sender || (args[0] ? args[0].replace(/\D/g, '') + '@s.whatsapp.net' : null)
  if (!quien) return m.reply(`Menciona a la persona\nEjemplo: *${usedPrefix}${command} @usuario spam*`)

  let numero = phoneOf(conn.resolveUser?.(quien)?.jid || quien)
  let jid = numero + '@s.whatsapp.net'

  if (command === 'unbanuser' || command === 'desbanear') {
    if (!isOwner && !isROwner) return m.reply('❌ Solo el owner puede quitar el baneo')
    let antes = chat.bannedUsers.length
    chat.bannedUsers = chat.bannedUsers.filter(u => u.numero !== numero)
    if (chat.bannedUsers.length === antes) return m.reply('Esa persona no está baneada aquí')
    return conn.sendMessage(m.chat, {
      text: `✅ @${numero} ya puede volver al grupo`,
      mentions: [jid]
    }, { quoted: m })
  }

  // banuser
  if (!isAdmin && !isOwner && !isROwner) return m.reply('❌ Solo admins pueden banear')
  if (!isBotAdmin) return m.reply('❌ No soy admin, no lo puedo sacar')

  let motivo = args.slice(1).join(' ') || ''
  if (!chat.bannedUsers.some(u => u.numero === numero)) {
    chat.bannedUsers.push({ numero, motivo, por: phoneOf(m.sender), fecha: Date.now() })
  }

  await conn.groupParticipantsUpdate(m.chat, [jid], 'remove').catch(() => null)
  return conn.sendMessage(m.chat, {
    text: `🚫 @${numero} fue sacado y baneado${motivo ? `\n📝 Motivo: ${motivo}` : ''}\n\nSi lo vuelven a meter lo saco otra vez. Solo el owner lo libera con *${usedPrefix}unbanuser @${numero}*`,
    mentions: [jid]
  }, { quoted: m })
}

// Esto corre en cada mensaje: si un baneado logró entrar, lo saca
handler.before = async function (m, { conn, isBotAdmin }) {
  if (!m.isGroup || m.fromMe || !isBotAdmin) return
  let chat = global.db.data.chats[m.chat]
  if (!chat?.bannedUsers?.length) return

  // Revisar máximo cada 20 segundos por grupo para no saturar
  global.banCheck = global.banCheck || {}
  if (Date.now() - (global.banCheck[m.chat] || 0) < 20000) return
  global.banCheck[m.chat] = Date.now()

  let metadata = await conn.groupMetadata(m.chat).catch(() => null)
  if (!metadata) return

  const numeroDe = (p) => phoneOf(p.phoneNumber || conn.resolveUser?.(p.id)?.jid || p.jid || p.id)
  let baneados = chat.bannedUsers.map(u => u.numero)

  // Sacar a los baneados que estén adentro
  for (let p of metadata.participants || []) {
    if (baneados.includes(numeroDe(p))) {
      await conn.groupParticipantsUpdate(m.chat, [numeroDe(p) + '@s.whatsapp.net'], 'remove').catch(() => null)
    }
  }

  // Rechazar solicitudes de entrada de baneados
  let solicitudes = await conn.groupRequestParticipantsList(m.chat).catch(() => [])
  for (let s of solicitudes || []) {
    let num = phoneOf(conn.resolveUser?.(s.jid)?.jid || s.jid)
    if (baneados.includes(num)) {
      await conn.groupRequestParticipantsUpdate(m.chat, [num + '@s.whatsapp.net'], 'reject').catch(() => null)
    }
  }
}

handler.help = ['banuser', 'unbanuser', 'listban']
handler.tags = ['group']
handler.command = /^(banuser|kickban|unbanuser|desbanear|listban|baneados)$/i
handler.group = true

export default handler