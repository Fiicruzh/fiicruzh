require("dotenv").config();

const {
Client,
GatewayIntentBits,
ActionRowBuilder,
ButtonBuilder,
ButtonStyle,
Events,
EmbedBuilder,
AttachmentBuilder
} = require("discord.js");

const Canvas = require("canvas");
const axios = require("axios");

const client = new Client({
intents:[
GatewayIntentBits.Guilds,
GatewayIntentBits.GuildMembers,
GatewayIntentBits.GuildMessages,
GatewayIntentBits.MessageContent
]
});

const cooldown = new Map();

/* ================= BOT READY ================= */

client.once(Events.ClientReady, async () => {

console.log(`Bot aktif sebagai ${client.user.tag}`);

/* ================= ROLE PANEL ================= */

try{

const roleChannel = await client.channels.fetch(process.env.ROLE_CHANNEL_ID).catch(()=>null);

if(roleChannel){

const embed = new EmbedBuilder()
.setColor("#5865F2")
.setTitle("Get Role by Fii")
.setDescription("Klik tombol untuk mengambil role byFiiCruzh.");

const row = new ActionRowBuilder().addComponents(

new ButtonBuilder()
.setCustomId("man_role")
.setLabel("MAN 💪")
.setStyle(ButtonStyle.Primary),

new ButtonBuilder()
.setCustomId("woman_role")
.setLabel("WOMAN 🌸")
.setStyle(ButtonStyle.Secondary),

new ButtonBuilder()
.setCustomId("gaming_role")
.setLabel("GAMING 🎮")
.setStyle(ButtonStyle.Success),

new ButtonBuilder()
.setCustomId("admin_role")
.setLabel("ADMIN 👑")
.setStyle(ButtonStyle.Danger)

);

let messages = await roleChannel.messages.fetch({limit:10});
let panel = messages.find(m=>m.author.id === client.user.id);

if(panel){

await panel.edit({
embeds:[embed],
components:[row]
});

}else{

await roleChannel.send({
embeds:[embed],
components:[row]
});

}

}

}catch(err){
console.log("Error role panel:", err);
}

/* ================= VERIFY PANEL ================= */

try{

const verifyChannel = await client.channels.fetch(process.env.VERIFY_CHANNEL_ID).catch(()=>null);

if(verifyChannel){

const embed = new EmbedBuilder()
.setColor("Green")
.setTitle("Server Verification")
.setDescription("Klik tombol untuk mendapatkan akses server.");

const button = new ButtonBuilder()
.setCustomId("verify_button")
.setLabel("✅ Verify")
.setStyle(ButtonStyle.Success);

const row = new ActionRowBuilder().addComponents(button);

let messages = await verifyChannel.messages.fetch({limit:10});
let panel = messages.find(m=>m.author.id === client.user.id);

if(panel){

await panel.edit({
embeds:[embed],
components:[row]
});

}else{

await verifyChannel.send({
embeds:[embed],
components:[row]
});

}

}

}catch(err){
console.log("Error verify panel:", err);
}

});

/* ================= AI GREETING ================= */

async function getAIGreeting(){

try{

const res = await axios.get(process.env.AI_API);
return res.data.content;

}catch{
return "Welcome to our community!";
}

}

/* ================= WELCOME IMAGE ================= */

async function createWelcome(member){

const canvas = Canvas.createCanvas(1024,450);
const ctx = canvas.getContext("2d");

const background = await Canvas.loadImage(process.env.BACKGROUND_URL);
ctx.drawImage(background,0,0,canvas.width,canvas.height);

ctx.fillStyle="#ffffff";
ctx.textAlign="center";

ctx.font="50px Sans";
ctx.fillText("WELCOME",512,120);

ctx.font="40px Sans";
ctx.fillText(member.user.username,512,180);

ctx.font="30px Sans";
ctx.fillText(`Member #${member.guild.memberCount}`,512,230);

ctx.beginPath();
ctx.arc(512,330,90,0,Math.PI*2,true);
ctx.closePath();
ctx.clip();

const avatar = await Canvas.loadImage(
member.user.displayAvatarURL({extension:"png"})
);

ctx.drawImage(avatar,422,240,180,180);

return new AttachmentBuilder(canvas.toBuffer(),"welcome.png");

}

/* ================= GOODBYE IMAGE ================= */

async function createGoodbye(member){

const canvas = Canvas.createCanvas(1024,450);
const ctx = canvas.getContext("2d");

const background = await Canvas.loadImage(process.env.BACKGROUND_URL);
ctx.drawImage(background,0,0,canvas.width,canvas.height);

ctx.fillStyle="#ffffff";
ctx.textAlign="center";

ctx.font="50px Sans";
ctx.fillText("GOODBYE",512,150);

ctx.font="40px Sans";
ctx.fillText(member.user.username,512,220);

ctx.beginPath();
ctx.arc(512,330,90,0,Math.PI*2,true);
ctx.closePath();
ctx.clip();

const avatar = await Canvas.loadImage(
member.user.displayAvatarURL({extension:"png"})
);

ctx.drawImage(avatar,422,240,180,180);

return new AttachmentBuilder(canvas.toBuffer(),"goodbye.png");

}

/* ================= MEMBER JOIN ================= */

client.on(Events.GuildMemberAdd, async member => {

const channel = member.guild.channels.cache.get(process.env.WELCOME_CHANNEL);
if(!channel) return;

const greeting = await getAIGreeting();
const image = await createWelcome(member);

const embed = new EmbedBuilder()
.setColor("#ff00ff")
.setTitle("🚀 Welcome")
.setDescription(`

Welcome ${member}

💬 **Message**
"${greeting}"

📊 Member Count: **${member.guild.memberCount}**

Click button below to verify

`)
.setImage("attachment://welcome.png");

const row = new ActionRowBuilder().addComponents(

new ButtonBuilder()
.setLabel("Go To Verification")
.setStyle(ButtonStyle.Link)
.setURL(`https://discord.com/channels/${member.guild.id}/${process.env.VERIFY_CHANNEL_ID}`)

);

channel.send({
embeds:[embed],
files:[image],
components:[row]
});

});

/* ================= GOODBYE ================= */

client.on(Events.GuildMemberRemove, async member=>{

const channel = member.guild.channels.cache.get(process.env.WELCOME_CHANNEL);
if(!channel) return;

const image = await createGoodbye(member);

const embed = new EmbedBuilder()
.setColor("Red")
.setTitle("👋 Member Left")
.setDescription(`${member.user.tag} keluar dari server`)
.setImage("attachment://goodbye.png")
.setTimestamp();

channel.send({
embeds:[embed],
files:[image]
});

});

/* ================= BUTTON SYSTEM ================= */

client.on(Events.InteractionCreate, async interaction => {

if(!interaction.isButton()) return;

try{

await interaction.deferReply({flags:64});

const member = interaction.member;

if(cooldown.has(member.id)){
if(Date.now() - cooldown.get(member.id) < 3000){
return interaction.editReply({content:"Tunggu beberapa detik sebelum klik lagi."});
}
}

cooldown.set(member.id, Date.now());

/* VERIFY */

if(interaction.customId === "verify_button"){

const role = interaction.guild.roles.cache.get(process.env.VERIFY_ROLE_ID);

await member.roles.add(role).catch(()=>{});

return interaction.editReply({content:"✅ Kamu berhasil diverifikasi!"});

}

/* MAN */

if(interaction.customId === "man_role"){

await member.roles.remove(process.env.WOMAN_ROLE_ID).catch(()=>{});
await member.roles.add(process.env.MAN_ROLE_ID).catch(()=>{});

return interaction.editReply({content:"Role MAN 💪 diberikan"});

}

/* WOMAN */

if(interaction.customId === "woman_role"){

await member.roles.remove(process.env.MAN_ROLE_ID).catch(()=>{});
await member.roles.add(process.env.WOMAN_ROLE_ID).catch(()=>{});

return interaction.editReply({content:"Role WOMAN 🌸 diberikan"});

}

/* GAMING */

if(interaction.customId === "gaming_role"){

await member.roles.add(process.env.GAMING_ROLE_ID).catch(()=>{});

return interaction.editReply({content:"Role GAMING 🎮 diberikan"});

}

/* ADMIN REQUEST */

if(interaction.customId === "admin_role"){

await interaction.editReply({content:"Request admin dikirim."});

const row = new ActionRowBuilder().addComponents(

new ButtonBuilder()
.setCustomId(`approve_admin_${member.id}`)
.setLabel("Approve")
.setStyle(ButtonStyle.Success),

new ButtonBuilder()
.setCustomId(`deny_admin_${member.id}`)
.setLabel("Tolak")
.setStyle(ButtonStyle.Danger)

);

const embed = new EmbedBuilder()
.setColor("Yellow")
.setTitle("Request Admin")
.setDescription(`${member} meminta role ADMIN`);

const msg = await interaction.channel.send({
content:`<@&${process.env.DEV_ROLE_ID}>`,
embeds:[embed],
components:[row]
});

setTimeout(()=>{msg.delete().catch(()=>{});},15000);

}

/* APPROVE ADMIN */

if(interaction.customId.startsWith("approve_admin_")){

if(!interaction.member.roles.cache.has(process.env.DEV_ROLE_ID)){
return interaction.editReply({content:"Hanya DEV yang bisa approve."});
}

const userId = interaction.customId.split("_")[2];
const target = await interaction.guild.members.fetch(userId);

await target.roles.add(process.env.ADMIN_ROLE_ID).catch(()=>{});

/* PESAN DI CHANNEL */

const msg = await interaction.channel.send(
`🎉 ${target} kamu telah di approve oleh DEV dan sekarang menjadi ADMIN di server **Afk**`
);

/* AUTO DELETE */

setTimeout(()=>{
msg.delete().catch(()=>{});
},10000);

await interaction.editReply({
content:`✅ ${target.user.tag} sekarang ADMIN`
});

await interaction.message.edit({components:[]});

}

/* DENY ADMIN */

if(interaction.customId.startsWith("deny_admin_")){

if(!interaction.member.roles.cache.has(process.env.DEV_ROLE_ID)){
return interaction.editReply({content:"Hanya DEV yang bisa menolak."});
}

const userId = interaction.customId.split("_")[2];
const target = await interaction.guild.members.fetch(userId);

await interaction.editReply({
content:`❌ Request ${target.user.tag} ditolak`
});

await interaction.message.edit({components:[]});

}

}catch(err){
console.log("Interaction Error:",err);
}

});

/* ================= ERROR HANDLER ================= */

client.on("error", console.error);

process.on("unhandledRejection", error=>{
console.error("Unhandled promise rejection:", error);
});

client.login(process.env.TOKEN);