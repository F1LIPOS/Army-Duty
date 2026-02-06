// Načtení .env (TOKEN)
require("dotenv").config();

// Import discord.js
const { 
  Client, 
  GatewayIntentBits, 
  SlashCommandBuilder 
} = require("discord.js");

// Vytvoření klienta
const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

// Uložiště služeb
const sluzby = new Map();

// ID tvého serveru (nahraď vlastním)
const GUILD_ID = "1467912808044695679";

// Když se bot zapne
client.once("clientReady", async () => {
  console.log(`🪖 Bot online jako ${client.user.tag}`);

  // Registrace slash commandu pro konkrétní server
  const sluzbaCmd = new SlashCommandBuilder()
    .setName("sluzba")
    .setDescription("Army služba")
    .addSubcommand(sub =>
      sub.setName("start").setDescription("Nástup do služby")
    )
    .addSubcommand(sub =>
      sub.setName("pauza").setDescription("Začít pauzu")
    )
    .addSubcommand(sub =>
      sub.setName("pauza-konec").setDescription("Ukončit pauzu")
    )
    .addSubcommand(sub =>
      sub.setName("konec").setDescription("Ukončit službu")
    );

  // Registrace pro konkrétní server (lokální příkaz)
  await client.application.commands.create(sluzbaCmd, GUILD_ID);
  console.log("✅ Slash command /sluzba zaregistrován pro server");
});

// Reakce na slash příkazy
client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;
  console.log("Přišel příkaz:", interaction.commandName, interaction.options.getSubcommand());

  if (interaction.commandName !== "sluzba") return;

  const userId = interaction.user.id;
  const sub = interaction.options.getSubcommand();

  // START SLUŽBY
  if (sub === "start") {
    if (sluzby.has(userId)) {
      return interaction.reply({
        content: "❌ Už jsi ve službě.",
        ephemeral: true
      });
    }

    sluzby.set(userId, {
      start: Date.now(),
      pauzy: [],
      aktivniPauza: null
    });

    return interaction.reply("🪖 Nastoupil jsi do služby.");
  }

  const data = sluzby.get(userId);
  if (!data) {
    return interaction.reply({
      content: "❌ Nejsi ve službě.",
      ephemeral: true
    });
  }

  // PAUZA
  if (sub === "pauza") {
    if (data.aktivniPauza) {
      return interaction.reply("☕ Už máš pauzu.");
    }

    data.aktivniPauza = Date.now();
    return interaction.reply("☕ Pauza zahájena.");
  }

  // KONEC PAUZY
  if (sub === "pauza-konec") {
    if (!data.aktivniPauza) {
      return interaction.reply("❌ Nemáš aktivní pauzu.");
    }

    data.pauzy.push({
      start: data.aktivniPauza,
      end: Date.now()
    });

    data.aktivniPauza = null;
    return interaction.reply("✅ Pauza ukončena.");
  }

  // KONEC SLUŽBY
  if (sub === "konec") {
    const konec = Date.now();

    let pauzaCelkem = 0;
    for (const p of data.pauzy) {
      pauzaCelkem += p.end - p.start;
    }

    const cistyCas = (konec - data.start) - pauzaCelkem;

    const hodiny = Math.floor(cistyCas / 3600000);
    const minuty = Math.floor((cistyCas / 60000) % 60);

    sluzby.delete(userId);

    return interaction.reply(
      `🪖 **Služba ukončena**\n⏱ Odslouženo: **${hodiny}h ${minuty}m**`
    );
  }
});

// Přihlášení bota
client.login(process.env.TOKEN);
