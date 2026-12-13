import express from 'express';
import { readFile, readdir } from 'node:fs/promises';
import { Client, GatewayIntentBits, Events, EmbedBuilder, AttachmentBuilder } from 'discord.js';

const TOKEN = process.env.TOKEN;
const PREFIX = '実績';

const app = express();
app.get('/', (_req, res) => res.send('alive'));
app.listen(process.env.PORT || 3000);

const PRODUCTS = [
  { name: 'Discordアイコン素材集（ブルー）', reviews: [
    '青の配色がきれいでそのまま使えました。透過もちゃんとしてて助かる。',
    '手持ちのアイコンに飽きたので購入。青系で揃うのが良い。',
    '素材の数が多くて作業が捗りました。',
    '値段の割に量が多い。ただ一部サイズが小さいのが惜しい。',
  ]},
  { name: 'ぽかぽかハウス', reviews: [
    '屋根のピンクがかわいくて即決。デスクトップの壁紙にしてます。',
    'のんびりした表情が癒やされる。作業用に最適。',
    '色のバランスが独特でクセになる。',
    '思ったより解像度が高くて満足。',
  ]},
  { name: 'ミントのヘッドセット', reviews: [
    'ヘッドホンの色がいい。通話用アイコンに使ってます。',
    'ゆるい顔してるのに機材感があって好き。',
    'ミントグリーンが珍しくて購入。友達にも好評でした。',
    '軽いタッチの絵で見ていて疲れない。',
  ]},
  { name: 'Discordアイコン素材集（レッド）', reviews: [
    '赤は目立つので通知用アイコンに。主張が強くて良い。',
    '赤系でまとめたい時に重宝します。',
    '発色がきれい。安いのに質が高い。',
    '色違いで揃えたくなる。',
  ]},
  { name: 'キャップのブルースライム', reviews: [
    'キャップの被り方が絶妙。ノリが良くて気に入ってます。',
    '青のスライムにピンクのキャップが合ってる。',
    '元気な表情でサーバーの雰囲気が明るくなった。',
    'もう少しポーズ違いがあると嬉しい。',
  ]},
  { name: 'ももりんぐ', reviews: [
    'ピンクのフォルムがとにかくかわいい。保存確定。',
    '目つきが強めでそこが好き。',
    '果物モチーフで珍しい。コレクションに追加しました。',
    '黄色の背景との相性が最高。',
  ]},
  { name: 'Discordアイコン素材集（オレンジ）', reviews: [
    'オレンジは暖かみがあって使いやすい。',
    '夕方っぽい色で雰囲気が出る。',
    '派手すぎず地味すぎず、ちょうどいい。',
    'サイズ違いも入ってて親切。',
  ]},
  { name: 'Discordアイコン素材集（ライトブルー）', reviews: [
    '淡い色で目に優しい。長時間見ても平気。',
    'さわやかな印象でお気に入り。',
    '落ち着いた配色でどんなサーバーにも合う。',
    'くすみ系が好きな人に刺さると思う。',
  ]},
  { name: 'Discordアイコン素材集（グリーン）', reviews: [
    '緑は見ていて落ち着く。自然な色味。',
    '爽やかでいい。緑系を探してたので助かった。',
    '彩度が控えめで上品。',
    '安定の使いやすさ。',
  ]},
];

const pick = a => a[Math.floor(Math.random() * a.length)];

let FILES = [];
try {
  FILES = (await readdir('./images'))
    .filter(f => /\.(png|jpe?g|webp)$/i.test(f))
    .sort();
} catch { console.log('images フォルダが無い'); }

const client = new Client({ intents: [
  GatewayIntentBits.Guilds,
  GatewayIntentBits.GuildMessages,
  GatewayIntentBits.MessageContent,
  GatewayIntentBits.GuildMembers,
]});

client.on(Events.MessageCreate, async msg => {
  if (msg.author.bot) return;
  if (!msg.content.startsWith(PREFIX)) return;
  if (!FILES.length) return msg.reply('画像がありません。');

  const i = Math.floor(Math.random() * FILES.length);
  const p = PRODUCTS[i % PRODUCTS.length];
  const rating = pick([5, 5, 5, 4, 4, 3]);
  const price = Math.floor(Math.random() * 29 + 1) * 100;

  let buyer = msg.author;
  try {
    const members = await msg.guild.members.fetch();
    const pool = [...members.values()].filter(m => !m.user.bot);
    if (pool.length) buyer = pick(pool);
  } catch {}

  const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating);
  const time = new Date().toLocaleTimeString('ja-JP', {
    timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit',
  });

  const embed = new EmbedBuilder()
    .setColor(0xF1C40F)
    .setTitle('💰 販売実績')
    .addFields(
      { name: 'サーバー', value: msg.guild.name, inline: false },
      { name: '購入者', value: `<@${buyer.id}>`, inline: false },
      { name: '商品', value: p.name, inline: false },
      { name: '金額', value: `¥${price.toLocaleString('ja-JP')}`, inline: false },
      { name: 'レビュー', value: `${stars}\n${pick(p.reviews)}`, inline: false },
    )
    .setThumbnail(`attachment://${FILES[i]}`)
    .setFooter({ text: `全サーバーの販売実績 | 今日 ${time}` });

  const file = new AttachmentBuilder(await readFile(`./images/${FILES[i]}`), { name: FILES[i] });
  await msg.reply({ embeds: [embed], files: [file] });
});

client.once(Events.ClientReady, c => console.log(`ログイン: ${c.user.tag}`));
client.login(TOKEN);
