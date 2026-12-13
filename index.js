import express from 'express';
import { readFile, readdir } from 'node:fs/promises';
import {
  Client,
  GatewayIntentBits,
  Events,
  EmbedBuilder,
  AttachmentBuilder,
  SlashCommandBuilder,
} from 'discord.js';

const TOKEN = process.env.TOKEN;

const app = express();
app.get('/', (_req, res) => res.send('alive'));
app.listen(process.env.PORT || 3000);

const PRODUCTS = [
  {
    name: '石垢バウンティ',
    reviews: [
      'ダイヤが大量に入ってて引き継ぎも一瞬でした！神引きできて最高です。',
      '超フェス狙いで購入しました。対応が早くて安心して取引できました！',
      '初めての購入でしたが丁寧に案内してもらえてスムーズにログインできました。',
      'コスパ最強です。またサブ垢が欲しくなったらリピートします！',
    ],
  },
  {
    name: 'Fortnite課金代行',
    reviews: [
      '正規よりかなり安くV-Bucksをチャージできて大満足です！',
      'BANなどの心配もなく、すぐ反映されて欲しいスキンが買えました！',
      '作業がめちゃくちゃ早くて助かりました。またお願いします！',
      '友達にもおすすめしました。対応が丁寧で信頼できます。',
    ],
  },
  {
    name: 'Netflix',
    reviews: [
      '4K画質で問題なく視聴できています！手続きもすぐ終わりました。',
      '毎月のサブスク代がかなり浮いて助かってます。動作も安定してます！',
      'すぐにアカウント情報が届いてその日のうちに映画が見れました！',
      '対応がスピーディーで安心感があります。また更新時期にお願いします。',
    ],
  },
  {
    name: 'Amazonプライム・ビデオ',
    reviews: [
      'ちゃんと使えてよかった！',
      'アニメも映画も問題なく見れてます。安くて本当にありがたいです！',
      '購入してから使えるようになるまでがとても早かったです！',
      'スマホでもテレビでも問題なく視聴できて大満足です。',
    ],
  },
  {
    name: 'Spotify premium',
    reviews: [
      '広告なしでオフライン再生もバッチリ使えてます！最高です。',
      'ずっと通常プランだったので快適すぎて感動しました。対応も早いです！',
      '問題なくプレミアム化できました！お気に入りの曲が聴き放題で嬉しい。',
      '安くてすぐ使えるようになるのでコスパ抜群です。また利用します！',
    ],
  },
  {
    name: 'ゲーム垢買取',
    reviews: [
      '思ったより高く売れてよかった！',
      '査定から入金までがとにかく早くて助かりました！対応も丁寧です。',
      '他よりも高い金額で買い取ってもらえて大満足です！',
      '初めてのアカウント売却で不安でしたが、分かりやすく案内してくれました。',
    ],
  },
];

const pick = a => a[Math.floor(Math.random() * a.length)];

let FILES = [];
try {
  FILES = (await readdir('./images'))
    .filter(f => /\.(png|jpe?g|webp)$/i.test(f))
    .sort();
} catch {
  console.log('images フォルダが無い（画像なしで動作します）');
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
  ],
});

client.once(Events.ClientReady, async c => {
  console.log(`ログイン: ${c.user.tag}`);

  const command = new SlashCommandBuilder()
    .setName('実績')
    .setDescription('販売実績をランダムに表示します');

  try {
    await c.application.commands.set([command]);
    console.log('スラッシュコマンド /実績 を登録しました');
  } catch (err) {
    console.error('コマンド登録エラー:', err);
  }
});

client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== '実績') return;

  await interaction.deferReply();

  const p = pick(PRODUCTS);
  const rating = pick([5, 5, 5, 4, 4]);
  const price = Math.floor(Math.random() * 29 + 1) * 100;

  let buyer = interaction.user;
  try {
    const members = await interaction.guild.members.fetch();
    const pool = [...members.values()].filter(m => !m.user.bot);
    if (pool.length) buyer = pick(pool);
  } catch {}

  const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating);
  const time = new Date().toLocaleTimeString('ja-JP', {
    timeZone: 'Asia/Tokyo',
    hour: '2-digit',
    minute: '2-digit',
  });

  const embed = new EmbedBuilder()
    .setColor(0xF1C40F)
    .setTitle('💰 販売実績')
    .addFields(
      { name: 'サーバー', value: interaction.guild.name, inline: false },
      { name: '購入者', value: `<@${buyer.id}>`, inline: false },
      { name: '商品', value: p.name, inline: false },
      { name: '金額', value: `¥${price.toLocaleString('ja-JP')}`, inline: false },
      { name: 'レビュー', value: `${stars}\n${pick(p.reviews)}`, inline: false },
    )
    .setFooter({ text: `全サーバーの販売実績 | 今日 ${time}` });

  const payload = { embeds: [embed] };

  if (FILES.length > 0) {
    const imgName = pick(FILES);
    embed.setThumbnail(`attachment://${imgName}`);
    const file = new AttachmentBuilder(await readFile(`./images/${imgName}`), { name: imgName });
    payload.files = [file];
  }

  await interaction.editReply(payload);
});

client.login(TOKEN);
