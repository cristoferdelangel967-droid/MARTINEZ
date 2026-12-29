import fs from 'fs';
import sharp from 'sharp';
import {sticker} from '../src/libraries/sticker.js';
import uploadFile from '../src/libraries/uploadFile.js';
import uploadImage from '../src/libraries/uploadImage.js';
import {webp2png} from '../src/libraries/webp2mp4.js';

const handler = async (m, {conn, args, isAdmin, isOwner}) => {
  // Solo admins y owner
  if (!isAdmin && !isOwner) return;

  const idioma = global.db.data.users[m.sender]?.language || global.defaultLenguaje
  const _translate = JSON.parse(fs.readFileSync(`./src/languages/${idioma}.json`))
  const tradutor = _translate.plugins.sticker_sticker

  // Quita el comando con o sin prefijo: s, .s, !s, #s, /s, .sticker...
  let texto = (m.text || '').replace(/^[.!#\/]?(s|sticker|stik|sgif)(\s+|$)/i, '').trim()
  let argsManual = texto ? texto.split(/\s+/) : (args || [])

  let stiker = false;
  try {
    const q = m.quoted ? m.quoted : m;
    const mime = (q.msg || q).mimetype || q.mediaType || '';
    const metadata = { isAiSticker: true }

    if (/webp|image|video/g.test(mime)) {
      let img = await q.download?.();
      if (!img) throw `Responde a una imagen o video con *s* o *.s*`;

      if (/image|webp/g.test(mime)) {
        try {
          img = await sharp(img, { animated: /webp/g.test(mime) })
            .resize(512, 512, {
              fit: 'contain',
              background: { r: 0, g: 0, b: 0, alpha: 0 }
            })
            .png()
            .toBuffer()
        } catch (e) {
          console.error('sharp:', e.message)
        }
      }

      try {
        stiker = await sticker(img, false, global.packname, global.author, ["✨"], metadata);
      } catch (e) {
        console.error(e);
      } finally {
        if (!stiker) {
          let out;
          if (/webp/g.test(mime)) out = await webp2png(img);
          else if (/image/g.test(mime)) out = await uploadImage(img);
          else if (/video/g.test(mime)) out = await uploadFile(img);
          if (typeof out !== 'string') out = await uploadImage(img);
          stiker = await sticker(false, out, global.packname, global.author, ["✨"], metadata);
        }
      }
    } else if (argsManual[0]) {
      if (isUrl(argsManual[0])) stiker = await sticker(false, argsManual[0], global.packname, global.author, ["✨"], metadata);
      else return m.reply(`Responde a una imagen/video con *s* o *.s*, o pon un link\nEjemplo: *.s https://telegra.ph/file/0dc687c61410765e98de2.jpg*`);
    }
  } catch (e) {
    console.error(e);
    if (!stiker) stiker = e;
  } finally {
    if (stiker) conn.sendFile(m.chat, stiker, 'sticker.webp', '', m);
    else return m.reply(`Responde a una imagen o video con *s* o *.s*`);
  }
};

handler.help = ['s'];
handler.tags = ['sticker'];
// Prefijo opcional: responde a s, .s, !s, #s, /s (y sticker, stik, sgif igual)
handler.customPrefix = /^[.!#\/]?(s|sticker|stik|sgif)(\s+|$)/i;
handler.command = new RegExp;

export default handler;

const isUrl = (text) => {
  return text.match(new RegExp(/https?:\/\/(www\.)?[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_+.~#?&/=]*)(jpe?g|gif|png)/, 'gi'));
};