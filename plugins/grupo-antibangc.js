const COMANDOS_CRASH = /^\s*[.\/!#]\s*(bangc|buggc|crashgc|baneargc|tumbargc|bugchat|crashchat|forclose|virtex|bugwa|crashwa)\b/i

let handler = async (m, { conn, args, isAdmin, isOwner }) => {
  if (!m.isGroup) return
  if (!isAdmin && !isOwner) return m.reply('Solo admins pueden cambiar esto')

  let chat = global.db.data.chats[m.chat]
  let opcion = (args[0] || '').toLowerCase()

  if (opcion === 'on' || opcion === 'activar') {
    chat.antibangc = true
    return m.reply('🛡️ *AntiBangc activado*\nQuien mande .bangc o similares será expulsado')
  }
  if (opcion === 'off' || opcion === 'desactivar') {
    chat.antibangc = false
    return m.reply('🛡️ *AntiBangc desactivado*')
  }
  m.reply(`🛡️ AntiBangc: *${chat.antibangc === false ? 'desactivado' : 'activado'}*\n\n*.antibangc on* / *.antibangc off*`)
}

handler.before = async (m, { conn, isAdmin, isBotAdmin, isOwner }) => {
  if (!m.isGroup || m.fromMe) return
  if (isAdmin || isOwner) return

  let chat = global.db.data.chats[m.chat]
  if (chat?.antibangc === false) return

  let texto = m.text || ''
  let esCrash = COMANDOS_CRASH.test(texto) || texto.length > 15000
  if (!esCrash) return

  // Borrar el mensaje
  try { await conn.sendMessage(m.chat, { delete: m.key }) } catch {}

  if (!isBotAdmin) {
    await conn.sendMessage(m.chat, {
      text: `⚠️ @${m.sender.split('@')[0]} intentó tumbar el grupo, pero no soy admin y no lo puedo expulsar`,
      mentions: [m.sender]
    })
    return true
  }

  try {
    await conn.groupParticipantsUpdate(m.chat, [m.sender], 'remove')
    await conn.sendMessage(m.chat, {
      text: `🛡️ @${m.sender.split('@')[0]} fue expulsado por intentar tumbar el grupo`,
      mentions: [m.sender]
    })
  } catch (e) {
    console.log('AntiBangc no pudo expulsar:', e.message)
  }
  return true
}

handler.help = ['antibangc']
handler.tags = ['group']
handler.command = /^(antibangc|anticrash)$/i
handler.group = true

export default handler