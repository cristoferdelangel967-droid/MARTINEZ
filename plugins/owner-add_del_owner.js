import fs from 'fs';
import { phoneOf } from '../src/libraries/lid.js';

const handler = async (m, { conn, text, args, usedPrefix, command }) => {
  const datas = global
  const idioma = datas.db.data.users[m.sender].language || global.defaultLenguaje
  const _translate = JSON.parse(fs.readFileSync(`./src/languages/${idioma}.json`))
  const tradutor = _translate.plugins.owner_add_del_owner

  const why = `${tradutor.texto1[0]} ${usedPrefix + command}* @${m.sender.split('@')[0]}\n*◉ ${usedPrefix + command}* ${m.sender.split('@')[0]}\n*◉ ${usedPrefix + command}* <responder>`;
  const who = (await m.mentionedJid)[0] || (m.quoted ? await m?.quoted?.sender : text ? text.replace(/[^0-9]/g, '') + '@s.whatsapp.net' : false);
  if (!who) return conn.reply(m.chat, why, m, {mentions: [m.sender]});

  const toOwnerNumber = (jid) => {
    const resolved = conn.resolveUser?.(jid)?.jid || conn.decodeJid?.(jid) || jid;
    return phoneOf(resolved);
  };

  // Owner principal: el primero de global.owner (config.js), el que sale en el menú
  const ownerPrincipal = phoneOf(global.owner[0]?.[0]);

  switch (command) {
    case 'addowner': {
      const nuevoNumero = toOwnerNumber(who);
      if (global.owner.some(owner => phoneOf(owner[0]) === nuevoNumero)) {
        return conn.reply(m.chat, '⚠️ Ese número ya es owner', m);
      }
      global.owner.push([nuevoNumero]);
      await conn.reply(m.chat, tradutor.texto2, m);
      break;
    }
    case 'delowner': {
      const numeroAEliminar = toOwnerNumber(who);
      if (numeroAEliminar === ownerPrincipal) {
        return conn.reply(m.chat, '🚫 No se le puede quitar owner al owner principal', m);
      }
      const index = global.owner.findIndex(owner => phoneOf(owner[0]) === numeroAEliminar);
      if (index !== -1) {
        global.owner.splice(index, 1);
        await conn.reply(m.chat, tradutor.texto3, m);
      } else {
        await conn.reply(m.chat, tradutor.texto4, m);
      }
      break;
    }
  }
};
handler.command = /^(addowner|delowner)$/i;
handler.rowner = true;
handler.help = ['addowner', 'delowner'];
handler.tags = ['owner'];
export default handler;