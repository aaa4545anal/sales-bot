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

  // スラッシュコマンド /実績 を自動登録
  const command = new SlashCommandBuilder()
    .setName('
