import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  ATTRIBUTION_RULE_VERSION,
  attributeOrder,
  type ClickRecord,
  type CouponRecord,
} from "../src/lib/attribution/engine";

const db = new PrismaClient();
const NOW = new Date();

function d(offset: number, hour = 12) {
  const date = new Date(NOW);
  date.setDate(date.getDate() + offset);
  date.setHours(hour, 0, 0, 0);
  return date;
}

function rng(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const rand = rng(20261209);

async function reset() {
  await db.attribution.deleteMany();
  await db.order.deleteMany();
  await db.importBatch.deleteMany();
  await db.click.deleteMany();
  await db.trackingLink.deleteMany();
  await db.coupon.deleteMany();
  await db.payment.deleteMany();
  await db.message.deleteMany();
  await db.deliverable.deleteMany();
  await db.booking.deleteMany();
  await db.campaign.deleteMany();
  await db.shortlist.deleteMany();
  await db.rateCard.deleteMany();
  await db.portfolioItem.deleteMany();
  await db.creatorProfile.deleteMany();
  await db.notification.deleteMany();
  await db.auditLog.deleteMany();
  await db.user.deleteMany();
  await db.organization.deleteMany();
}

async function main() {
  await reset();
  const passwordHash = await bcrypt.hash("demo1234", 10);

  const ethiofresh = await db.organization.create({
    data: { name: "EthioFresh Foods", type: "BRAND", website: "https://ethiofresh.example" },
  });
  const sheba = await db.organization.create({
    data: { name: "Sheba Beauty", type: "BRAND", website: "https://shebabeauty.example" },
  });

  const admin = await db.user.create({
    data: {
      email: "admin@creatorbridge.et",
      name: "Rahel Admin",
      role: "ADMIN",
      passwordHash,
    },
  });

  const brandUser = await db.user.create({
    data: {
      email: "brand@ethiofresh.et",
      name: "Nahom Tesfaye",
      role: "BRAND",
      organizationId: ethiofresh.id,
      passwordHash,
    },
  });

  const shebaUser = await db.user.create({
    data: {
      email: "brand@sheba.et",
      name: "Eden Yohannes",
      role: "BRAND",
      organizationId: sheba.id,
      passwordHash,
    },
  });

  type CreatorSeed = {
    key: string;
    name: string;
    email: string;
    headline: string;
    niche: string;
    bio: string;
    location: string;
    languages: string;
    platforms: string[];
    followers: number;
    engagement: number;
    rating: number;
    ratingCount: number;
    verified: boolean;
    verificationStatus: string;
    avatarTone: string;
    rates: Array<{ service: string; price: number; days: number; description: string }>;
    portfolio: Array<{ title: string; url: string }>;
  };

  const creatorSeeds: CreatorSeed[] = [
    {
      key: "beza",
      name: "Beza Tesfaye",
      email: "beza@creatorbridge.et",
      headline: "Food stories, honest reviews and everyday Ethiopian kitchens",
      niche: "Food & Lifestyle",
      bio: "I make warm, practical food content for Ethiopian families — from fast weekday injera plates to festive recipe series. My audience trusts my taste tests and honest reviews. Available for recipe integrations, unboxings and story takeovers.",
      location: "Addis Ababa",
      languages: "Amharic, English",
      platforms: ["Instagram", "TikTok"],
      followers: 202000,
      engagement: 4.8,
      rating: 4.8,
      ratingCount: 14,
      verified: true,
      verificationStatus: "VERIFIED",
      avatarTone: "forest",
      rates: [
        { service: "Instagram Reel", price: 2500000, days: 4, description: "One 30–45s reel, scripted and edited." },
        { service: "Story set (5 frames)", price: 800000, days: 2, description: "Five story frames with link sticker." },
        { service: "TikTok video", price: 1800000, days: 3, description: "One native TikTok, usage rights 30 days." },
      ],
      portfolio: [
        { title: "Genfo breakfast series", url: "https://instagram.com/bezaeats" },
        { title: "Holiday juice tasting", url: "https://tiktok.com/@bezaeats" },
      ],
    },
    {
      key: "dawit",
      name: "Dawit Mekonnen",
      email: "dawit@creatorbridge.et",
      headline: "Tech reviews in Amharic for people who buy with their own money",
      niche: "Tech & Gadgets",
      bio: "Five years of consumer tech reviews for the Ethiopian market. I test phones, accessories and home gadgets in real conditions and explain the trade-offs in Amharic. Long-form reviews plus short explainers.",
      location: "Addis Ababa",
      languages: "Amharic, English",
      platforms: ["YouTube", "TikTok"],
      followers: 305000,
      engagement: 3.9,
      rating: 4.7,
      ratingCount: 9,
      verified: true,
      verificationStatus: "VERIFIED",
      avatarTone: "clay",
      rates: [
        { service: "YouTube dedicated review", price: 4500000, days: 7, description: "6–10 minute dedicated review with link." },
        { service: "TikTok product explainer", price: 3000000, days: 4, description: "60s explainer, one revision included." },
      ],
      portfolio: [
        { title: "Budget phone shootout", url: "https://youtube.com/@dawittech" },
        { title: "Solar power bank test", url: "https://tiktok.com/@dawittech" },
      ],
    },
    {
      key: "hana",
      name: "Hana Girma",
      email: "hana@creatorbridge.et",
      headline: "Beauty routines that work in Addis weather",
      niche: "Beauty & Fashion",
      bio: "Skincare and makeup creator focused on products that actually hold up in Addis Ababa. I document routines, ingredient checks and honest wear tests. I work with brands that share clear claims and fair pricing.",
      location: "Addis Ababa",
      languages: "Amharic, English",
      platforms: ["Instagram", "TikTok"],
      followers: 326000,
      engagement: 5.6,
      rating: 4.9,
      ratingCount: 21,
      verified: true,
      verificationStatus: "VERIFIED",
      avatarTone: "purple",
      rates: [
        { service: "Instagram Reel + 3 stories", price: 3000000, days: 4, description: "One reel and a three-frame story follow-up." },
        { service: "TikTok wear test", price: 2200000, days: 3, description: "Honest 7-day wear test format." },
        { service: "Event appearance", price: 5000000, days: 1, description: "Two-hour appearance with content rights." },
      ],
      portfolio: [
        { title: "Dry-season skincare routine", url: "https://instagram.com/hanaglow" },
        { title: "Foundation shade match", url: "https://tiktok.com/@hanaglow" },
      ],
    },
    {
      key: "yonas",
      name: "Yonas Alemu",
      email: "yonas@creatorbridge.et",
      headline: "Fitness for busy people, no gym required",
      niche: "Health & Fitness",
      bio: "Certified trainer making short, practical workouts for people with busy schedules. My audience is 25–40, mostly in Addis, and responds best to honest progress series and beginner-friendly plans.",
      location: "Addis Ababa",
      languages: "Amharic, English",
      platforms: ["Instagram", "YouTube"],
      followers: 102000,
      engagement: 6.1,
      rating: 4.6,
      ratingCount: 7,
      verified: false,
      verificationStatus: "VERIFIED",
      avatarTone: "amber",
      rates: [
        { service: "Workout series (3 reels)", price: 2400000, days: 7, description: "Three-part beginner series." },
        { service: "Supplement review", price: 1500000, days: 3, description: "Honest review with usage footage." },
      ],
      portfolio: [{ title: "20-minute home workout", url: "https://youtube.com/@yonasmoves" }],
    },
    {
      key: "selam",
      name: "Selam Bekele",
      email: "selam@creatorbridge.et",
      headline: "Travel Ethiopia slowly and well",
      niche: "Travel",
      bio: "Travel filmmaker and writer covering Ethiopian destinations, guesthouses and food trails. I produce cinematic destination pieces for tourism brands, hotels and transport companies.",
      location: "Bahir Dar",
      languages: "Amharic, English",
      platforms: ["Instagram", "YouTube"],
      followers: 150000,
      engagement: 4.4,
      rating: 4.8,
      ratingCount: 11,
      verified: true,
      verificationStatus: "VERIFIED",
      avatarTone: "blue",
      rates: [
        { service: "Destination film", price: 3800000, days: 10, description: "2–3 minute cinematic destination film." },
        { service: "Hotel feature + stories", price: 2000000, days: 5, description: "One feed post and four stories." },
      ],
      portfolio: [{ title: "Lake Tana weekend guide", url: "https://youtube.com/@selamtrav" }],
    },
    {
      key: "abel",
      name: "Abel Tadesse",
      email: "abel@creatorbridge.et",
      headline: "Comedy that brands can actually fit into",
      niche: "Comedy & Entertainment",
      bio: "Short-form comedy creator with a fast-growing TikTok audience. I build brand-safe sketches around everyday Ethiopian life and keep product mentions natural.",
      location: "Addis Ababa",
      languages: "Amharic",
      platforms: ["TikTok", "Instagram"],
      followers: 385000,
      engagement: 8.2,
      rating: 4.5,
      ratingCount: 6,
      verified: false,
      verificationStatus: "PENDING",
      avatarTone: "clay",
      rates: [
        { service: "Branded comedy sketch", price: 1800000, days: 4, description: "30–45s sketch, two concepts to choose from." },
        { service: "TikTok takeover", price: 900000, days: 2, description: "Three posts in one day." },
      ],
      portfolio: [{ title: "Monday morning sketch", url: "https://tiktok.com/@abelcomedy" }],
    },
    {
      key: "meron",
      name: "Meron Haile",
      email: "meron@creatorbridge.et",
      headline: "Real family life, practical products",
      niche: "Parenting & Family",
      bio: "Mother of two sharing honest parenting routines, school-prep tips and family product reviews. My community is highly engaged and asks a lot of questions before buying.",
      location: "Adama",
      languages: "Amharic, English",
      platforms: ["Instagram", "Facebook"],
      followers: 118000,
      engagement: 5.2,
      rating: 4.7,
      ratingCount: 8,
      verified: false,
      verificationStatus: "UNVERIFIED",
      avatarTone: "amber",
      rates: [
        { service: "Family product review", price: 2000000, days: 4, description: "One reel plus a Q&A story set." },
        { service: "School-prep series", price: 2800000, days: 6, description: "Two-part series across a week." },
      ],
      portfolio: [{ title: "School morning routine", url: "https://instagram.com/meronfamily" }],
    },
    {
      key: "kalkidan",
      name: "Kalkidan Assefa",
      email: "kalkidan@creatorbridge.et",
      headline: "Music, style and city culture",
      niche: "Music & Lifestyle",
      bio: "Culture and lifestyle creator covering new music, city events and personal style. I bring a young Addis audience and strong story engagement.",
      location: "Addis Ababa",
      languages: "Amharic, English",
      platforms: ["TikTok", "Instagram"],
      followers: 188000,
      engagement: 6.8,
      rating: 4.6,
      ratingCount: 5,
      verified: true,
      verificationStatus: "VERIFIED",
      avatarTone: "purple",
      rates: [
        { service: "Lifestyle reel", price: 1600000, days: 3, description: "One styled reel with trending audio." },
        { service: "Event coverage", price: 2400000, days: 2, description: "Live coverage and recap post." },
      ],
      portfolio: [{ title: "Addis after dark", url: "https://tiktok.com/@kalki" }],
    },
    {
      key: "samuel",
      name: "Samuel Getachew",
      email: "samuel@creatorbridge.et",
      headline: "Personal finance and business in plain Amharic",
      niche: "Business & Finance",
      bio: "Former banker explaining saving, credit and small business finance to Ethiopian viewers. Long-form YouTube plus LinkedIn explainers for professional audiences.",
      location: "Addis Ababa",
      languages: "Amharic, English",
      platforms: ["YouTube", "LinkedIn"],
      followers: 113000,
      engagement: 3.2,
      rating: 4.9,
      ratingCount: 12,
      verified: true,
      verificationStatus: "VERIFIED",
      avatarTone: "forest",
      rates: [
        { service: "YouTube explainer", price: 4000000, days: 7, description: "5–8 minute sponsored explainer." },
        { service: "LinkedIn post series", price: 1600000, days: 4, description: "Three sponsored LinkedIn posts." },
      ],
      portfolio: [{ title: "Saving your first 10,000 birr", url: "https://youtube.com/@sammoney" }],
    },
    {
      key: "lidiya",
      name: "Lidiya Solomon",
      email: "lidiya@creatorbridge.et",
      headline: "Small spaces, warm homes",
      niche: "Home & Decor",
      bio: "Interior styling creator focused on rented apartments and small spaces. I share affordable makeovers and locally sourced decor finds.",
      location: "Hawassa",
      languages: "Amharic, English",
      platforms: ["Instagram", "Pinterest"],
      followers: 82000,
      engagement: 4.9,
      rating: 4.4,
      ratingCount: 4,
      verified: false,
      verificationStatus: "PENDING",
      avatarTone: "blue",
      rates: [
        { service: "Room makeover reel", price: 1200000, days: 5, description: "One before/after makeover reel." },
        { service: "Decor haul", price: 900000, days: 3, description: "One haul video with product links." },
      ],
      portfolio: [{ title: "Rental kitchen makeover", url: "https://instagram.com/lidiya.home" }],
    },
  ];

  const creators: Record<string, { id: string; userId: string; email: string; name: string }> = {};

  for (const seed of creatorSeeds) {
    const user = await db.user.create({
      data: {
        email: seed.email,
        name: seed.name,
        role: "CREATOR",
        passwordHash,
      },
    });
    const profile = await db.creatorProfile.create({
      data: {
        userId: user.id,
        headline: seed.headline,
        niche: seed.niche,
        bio: seed.bio,
        location: seed.location,
        languages: seed.languages,
        platforms: JSON.stringify(seed.platforms),
        followers: seed.followers,
        engagement: seed.engagement,
        ratingAvg: seed.rating,
        ratingCount: seed.ratingCount,
        verified: seed.verified,
        verificationStatus: seed.verificationStatus,
        verificationSubmittedAt: seed.verificationStatus === "PENDING" ? d(-3) : d(-40),
        verificationNote: seed.verified
          ? "Identity and audience screenshots reviewed by the platform team."
          : seed.verificationStatus === "PENDING"
            ? "Submitted. Awaiting admin review."
            : null,
        avatarTone: seed.avatarTone,
        rateCards: {
          create: seed.rates.map((rate) => ({
            service: rate.service,
            description: rate.description,
            priceCents: rate.price,
            deliveryDays: rate.days,
          })),
        },
        portfolio: {
          create: seed.portfolio.map((item) => ({ title: item.title, url: item.url })),
        },
      },
    });
    creators[seed.key] = { id: profile.id, userId: user.id, email: seed.email, name: seed.name };
  }

  const campaign1 = await db.campaign.create({
    data: {
      orgId: ethiofresh.id,
      name: "Holiday Juice Launch",
      goal: "Launch the new mango–ginger juice line and drive trial in Addis supermarkets",
      brief:
        "Create warm, family-focused holiday content featuring the new mango–ginger juice. Show the product in a real home setting, mention the launch offer, and include the campaign code in the caption and stories. Avoid health claims; focus on taste and festive moments.",
      budgetCents: 45000000,
      startDate: d(-20),
      endDate: d(25),
      status: "ACTIVE",
    },
  });

  const campaign2 = await db.campaign.create({
    data: {
      orgId: ethiofresh.id,
      name: "Genfo & Honey Breakfast",
      goal: "Position the honey range as the everyday breakfast partner",
      brief:
        "Breakfast-series content with genfo and the new wildflower honey. Two creators, one long-form recipe and one short story set. Content should teach a quick recipe and link to the online shop.",
      budgetCents: 30000000,
      startDate: d(14),
      endDate: d(60),
      status: "ACTIVE",
    },
  });

  const campaign3 = await db.campaign.create({
    data: {
      orgId: ethiofresh.id,
      name: "New Year Family Bundle",
      goal: "Clear seasonal bundles and grow the online shop's first-party data",
      brief:
        "Promote the family bundle with a direct-response angle. Creators must use their tracking link and coupon in every mention, and share one unboxing plus one recipe idea.",
      budgetCents: 28000000,
      startDate: d(-120),
      endDate: d(-50),
      status: "COMPLETED",
    },
  });

  const campaign4 = await db.campaign.create({
    data: {
      orgId: sheba.id,
      name: "Holiday Glow with Sheba",
      goal: "Drive holiday gift-set sales and grow Instagram followers",
      brief:
        "Show a complete holiday glow routine using the Sheba gift set. One reel, three stories and a giveaway collab. Keep the tone warm and celebratory, with clear pricing and stockist information.",
      budgetCents: 32000000,
      startDate: d(-12),
      endDate: d(18),
      status: "ACTIVE",
    },
  });

  const campaign5 = await db.campaign.create({
    data: {
      orgId: sheba.id,
      name: "Sheba Lipstick Launch",
      goal: "Introduce the new matte lipstick range to a younger audience",
      brief:
        "Launch content for eight matte shades. Creators pick three shades, show a wear test and share the launch code. No filter that changes the product colour.",
      budgetCents: 20000000,
      startDate: d(-150),
      endDate: d(-70),
      status: "COMPLETED",
    },
  });

  const campaign6 = await db.campaign.create({
    data: {
      orgId: sheba.id,
      name: "Meskel Beauty Edit",
      goal: "Seasonal brand awareness around Meskel",
      brief: "Short seasonal content featuring the Meskel beauty edit. Awareness only, no discount code.",
      budgetCents: 15000000,
      startDate: d(-230),
      endDate: d(-190),
      status: "COMPLETED",
    },
  });

  const bookingSeeds = [
    {
      key: "b1",
      campaignId: campaign1.id,
      creatorId: creators.beza.id,
      status: "ACCEPTED",
      rate: 2500000,
      scope: "1 Instagram Reel + 5-frame story set",
      deadline: d(7),
      terms: "50% deposit on acceptance, balance after approval. 30-day organic usage; paid boosting quoted separately.",
      deliverables: [
        { title: "Instagram Reel — holiday juice moment", status: "SUBMITTED", due: d(2), url: "https://drive.example/beza-reel-draft" },
        { title: "Story set (5 frames)", status: "PENDING", due: d(5) },
      ],
      messages: [
        { from: "brand", body: "Excited to work together, Beza! The brief and product pack are in the shared folder." },
        { from: "creator", body: "Got it — I'll shoot the kitchen scene on Thursday and send the first cut for review." },
      ],
    },
    {
      key: "b2",
      campaignId: campaign1.id,
      creatorId: creators.hana.id,
      status: "ACCEPTED",
      rate: 3000000,
      scope: "1 Reel + 3 stories, cross-posted to TikTok",
      deadline: d(10),
      terms: "Deposit 50%, balance on approval. One revision round. Usage 30 days.",
      deliverables: [
        { title: "Reel — hosting with EthioFresh", status: "APPROVED", due: d(-1), url: "https://drive.example/hana-reel-final" },
        { title: "Story follow-up", status: "PENDING", due: d(8) },
      ],
      messages: [{ from: "brand", body: "The first cut looks great. Approved — please post Friday 11am." }],
    },
    {
      key: "b3",
      campaignId: campaign1.id,
      creatorId: creators.abel.id,
      status: "PENDING",
      rate: 1800000,
      scope: "1 branded comedy sketch",
      deadline: d(12),
      terms: "Standard platform terms. 50% deposit on acceptance.",
      deliverables: [{ title: "Branded sketch", status: "PENDING", due: d(12) }],
      messages: [],
    },
    {
      key: "b4",
      campaignId: campaign3.id,
      creatorId: creators.dawit.id,
      status: "COMPLETED",
      rate: 4500000,
      scope: "YouTube dedicated review + TikTok cutdown",
      deadline: d(-55),
      terms: "Full payment on approval. Usage 60 days.",
      deliverables: [
        { title: "YouTube family bundle review", status: "APPROVED", due: d(-60), url: "https://youtube.example/dawit-bundle" },
        { title: "TikTok cutdown", status: "APPROVED", due: d(-57), url: "https://tiktok.example/dawit-bundle" },
      ],
      messages: [{ from: "brand", body: "Strong review — thank you. Payment has been released." }],
    },
    {
      key: "b5",
      campaignId: campaign3.id,
      creatorId: creators.selam.id,
      status: "COMPLETED",
      rate: 3800000,
      scope: "Destination-style family bundle film",
      deadline: d(-52),
      terms: "Full payment on approval. Usage 45 days.",
      deliverables: [{ title: "Family bundle film", status: "APPROVED", due: d(-52), url: "https://youtube.example/selam-bundle" }],
      messages: [],
    },
    {
      key: "b6",
      campaignId: campaign2.id,
      creatorId: creators.meron.id,
      status: "COUNTERED",
      rate: 2200000,
      counterRate: 2600000,
      counterNote: "Happy to include a second story set and a still image for the same price.",
      scope: "1 recipe reel + Q&A story set",
      deadline: d(35),
      terms: "Standard platform terms. Two revision rounds.",
      deliverables: [{ title: "Breakfast recipe reel", status: "PENDING", due: d(35) }],
      messages: [
        { from: "creator", body: "Thank you for the brief. I've sent a counter with an extra story set included." },
      ],
    },
    {
      key: "b7",
      campaignId: campaign4.id,
      creatorId: creators.hana.id,
      status: "ACCEPTED",
      rate: 2800000,
      scope: "1 holiday glow reel + 3 stories",
      deadline: d(6),
      terms: "50% deposit on acceptance. One revision. 30-day usage.",
      deliverables: [
        { title: "Holiday glow reel", status: "SUBMITTED", due: d(1), url: "https://drive.example/hana-sheba-draft" },
        { title: "Story set", status: "PENDING", due: d(4) },
      ],
      messages: [{ from: "brand", body: "Loved the opening shot. Can we shorten the product close-up by two seconds?" }],
    },
    {
      key: "b8",
      campaignId: campaign5.id,
      creatorId: creators.beza.id,
      status: "COMPLETED",
      rate: 2000000,
      scope: "1 lifestyle reel + launch stories",
      deadline: d(-80),
      terms: "Full payment on approval. Usage 30 days.",
      deliverables: [{ title: "Lipstick lifestyle reel", status: "APPROVED", due: d(-82), url: "https://instagram.example/beza-sheba" }],
      messages: [],
    },
    {
      key: "b9",
      campaignId: campaign5.id,
      creatorId: creators.kalkidan.id,
      status: "COMPLETED",
      rate: 1600000,
      scope: "1 TikTok wear test",
      deadline: d(-76),
      terms: "Full payment on approval. Usage 30 days.",
      deliverables: [{ title: "Matte wear test", status: "APPROVED", due: d(-77), url: "https://tiktok.example/kalki-sheba" }],
      messages: [{ from: "creator", body: "The wear test is live. I've also added the code to the caption." }],
    },
    {
      key: "b10",
      campaignId: campaign4.id,
      creatorId: creators.lidiya.id,
      status: "PENDING",
      rate: 1200000,
      scope: "1 gift-set styling reel",
      deadline: d(9),
      terms: "Standard platform terms.",
      deliverables: [{ title: "Gift-set styling reel", status: "PENDING", due: d(9) }],
      messages: [],
    },
    {
      key: "b11",
      campaignId: campaign2.id,
      creatorId: creators.yonas.id,
      status: "ACCEPTED",
      rate: 2400000,
      scope: "3-part breakfast workout + honey recipe series",
      deadline: d(40),
      terms: "50% deposit on acceptance, balance on approval. Usage 45 days.",
      deliverables: [
        { title: "Breakfast series part 1", status: "PENDING", due: d(30) },
        { title: "Breakfast series part 2", status: "PENDING", due: d(37) },
      ],
      messages: [],
    },
  ] as const;

  const bookings: Record<string, { id: string; creatorId: string; campaignId: string }> = {};

  for (const seed of bookingSeeds) {
    const booking = await db.booking.create({
      data: {
        campaignId: seed.campaignId,
        creatorId: seed.creatorId,
        status: seed.status,
        rateCents: seed.rate,
        counterRateCents: "counterRate" in seed ? seed.counterRate : null,
        counterNote: "counterNote" in seed ? seed.counterNote : null,
        scope: seed.scope,
        terms: seed.terms,
        deadline: seed.deadline,
        createdAt: d(-18),
        deliverables: {
          create: seed.deliverables.map((item) => ({
            title: item.title,
            status: item.status,
            dueDate: item.due,
            contentUrl: "url" in item ? item.url : null,
            feedback: item.status === "SUBMITTED" ? "First cut shared for brand review." : null,
          })),
        },
      },
    });
    bookings[seed.key] = {
      id: booking.id,
      creatorId: seed.creatorId,
      campaignId: seed.campaignId,
    };

    const brandAuthor =
      seed.campaignId === campaign4.id || seed.campaignId === campaign5.id || seed.campaignId === campaign6.id
        ? shebaUser
        : brandUser;
    const creatorAuthor = { id: creators[Object.keys(creators).find((k) => creators[k].id === seed.creatorId)!].userId };

    for (const message of seed.messages) {
      await db.message.create({
        data: {
          bookingId: booking.id,
          senderId: message.from === "brand" ? brandAuthor.id : creatorAuthor.id,
          body: message.body,
          createdAt: d(-10),
        },
      });
    }
  }

  // Payment milestones
  const payments = [
    { booking: "b1", milestone: "Deposit (50%)", amount: 1250000, status: "PAID", reference: "TELEBIRR-884120" },
    { booking: "b1", milestone: "Balance on approval", amount: 1250000, status: "PENDING" },
    { booking: "b2", milestone: "Deposit (50%)", amount: 1500000, status: "CONFIRMED", reference: "CBE-2026-55180" },
    { booking: "b2", milestone: "Balance on approval", amount: 1500000, status: "PENDING" },
    { booking: "b4", milestone: "Full payment", amount: 4500000, status: "CONFIRMED", reference: "CBE-2026-51204" },
    { booking: "b5", milestone: "Full payment", amount: 3800000, status: "CONFIRMED", reference: "TELEBIRR-771900" },
    { booking: "b7", milestone: "Deposit (50%)", amount: 1400000, status: "PAID", reference: "TELEBIRR-889004" },
    { booking: "b7", milestone: "Balance on approval", amount: 1400000, status: "PENDING" },
    { booking: "b8", milestone: "Full payment", amount: 2000000, status: "CONFIRMED", reference: "CBE-2026-44012" },
    { booking: "b9", milestone: "Full payment", amount: 1600000, status: "DISPUTED", reference: "TELEBIRR-760144" },
    { booking: "b11", milestone: "Deposit (50%)", amount: 1200000, status: "PENDING" },
  ];

  for (const payment of payments) {
    await db.payment.create({
      data: {
        bookingId: bookings[payment.booking].id,
        milestone: payment.milestone,
        amountCents: payment.amount,
        status: payment.status,
        reference: payment.reference ?? null,
      },
    });
  }

  // Tracking links and coupons for accepted / completed collaborations
  const linkSeeds = [
    { booking: "b1", code: "beza-holiday", coupon: "BEZA15", discount: 15, dest: "/track/beza-holiday" },
    { booking: "b2", code: "hana-holiday", coupon: "HANA10", discount: 10, dest: "/track/hana-holiday" },
    { booking: "b4", code: "dawit-bundle", coupon: "DAWIT10", discount: 10, dest: "/track/dawit-bundle" },
    { booking: "b5", code: "selam-bundle", coupon: "SELAM10", discount: 10, dest: "/track/selam-bundle" },
    { booking: "b7", code: "hana-glow", coupon: "HANA15", discount: 15, dest: "/track/hana-glow" },
    { booking: "b8", code: "beza-lipstick", coupon: "BEZA20", discount: 20, dest: "/track/beza-lipstick" },
    { booking: "b9", code: "kalki-lipstick", coupon: "KALKI10", discount: 10, dest: "/track/kalki-lipstick" },
    { booking: "b11", code: "yonas-genfo", coupon: "YONAS10", discount: 10, dest: "/track/yonas-genfo" },
  ] as const;

  const linkByBooking: Record<string, { id: string; code: string; clicks: number }> = {};

  for (const seed of linkSeeds) {
    const link = await db.trackingLink.create({
      data: {
        bookingId: bookings[seed.booking].id,
        code: seed.code,
        destinationUrl: seed.dest,
      },
    });
    await db.coupon.create({
      data: {
        bookingId: bookings[seed.booking].id,
        code: seed.coupon,
        discountPct: seed.discount,
      },
    });
    linkByBooking[seed.booking] = { id: link.id, code: link.code, clicks: 0 };
  }

  // Generate tracked clicks over the last 75 days for each link.
  for (const seed of linkSeeds) {
    const link = linkByBooking[seed.booking];
    const count = 18 + Math.floor(rand() * 40);
    for (let i = 0; i < count; i++) {
      const offset = -Math.floor(rand() * 75);
      await db.click.create({
        data: {
          linkId: link.id,
          createdAt: d(offset, 6 + Math.floor(rand() * 16)),
          referrer: rand() > 0.5 ? "instagram" : "tiktok",
          userAgent: "Mozilla/5.0 (Linux; Android 13) CreatorBridgeDemo",
        },
      });
      link.clicks += 1;
    }
    await db.trackingLink.update({ where: { id: link.id }, data: { clicks: link.clicks } });
  }

  // Orders for both brands, then run the real attribution engine over them.
  const orgs = [
    {
      org: ethiofresh,
      prefix: "EF",
      count: 42,
      coupons: ["BEZA15", "HANA10", "DAWIT10", "SELAM10", "YONAS10"],
      names: [
        "Sara Bekele", "Michael Alemu", "Hanna Girma", "Samuel Tadesse", "Liya Mekonnen",
        "Abebe Kebede", "Marta Assefa", "Yonas Girma", "Selam Tesfaye", "Dawit Haile",
        "Eden Solomon", "Nahom Bekele", "Tigist Alemu", "Bereket Tadesse", "Meron Getachew",
        "Kalkidan Desta", "Fitsum Hailu", "Rahel Girma", "Getnet Assefa", "Sofia Mekonnen",
      ],
    },
    {
      org: sheba,
      prefix: "SB",
      count: 24,
      coupons: ["BEZA20", "HANA15", "KALKI10"],
      names: [
        "Hana Tesfaye", "Lydia Girma", "Mimi Alemu", "Ruth Solomon", "Bethel Tadesse",
        "Saron Bekele", "Eyerusalem Haile", "Mahlet Assefa", "Genet Mekonnen", "Birtukan Desta",
        "Tsion Girma", "Feven Tesfaye", "Meron Alemu", "Hiwot Bekele", "Saba Tadesse",
      ],
    },
  ];

  const stats: Record<string, { imported: number; attributed: number }> = {};

  for (const orgSeed of orgs) {
    const bookingsForOrg = await db.booking.findMany({
      where: { campaign: { orgId: orgSeed.org.id } },
      include: { trackingLink: true, coupon: true },
    });
    const coupons: CouponRecord[] = bookingsForOrg
      .filter((b) => b.coupon)
      .map((b) => ({ code: b.coupon!.code, bookingId: b.id }));
    const clicks: ClickRecord[] = [];
    for (const booking of bookingsForOrg) {
      if (!booking.trackingLink) continue;
      const events = await db.click.findMany({ where: { linkId: booking.trackingLink.id } });
      for (const event of events) {
        clicks.push({ id: event.id, bookingId: booking.id, createdAt: event.createdAt });
      }
    }

    let orderIndex = 1001;
    let attributed = 0;

    for (let i = 0; i < orgSeed.count; i++) {
      // A few orders are older than the tracked click history, so they stay organic.
      const age = i < 4 ? 100 + Math.floor(rand() * 25) : -Math.floor(rand() * 75);
      const couponChance = rand();
      const couponCode =
        couponChance < 0.42 ? orgSeed.coupons[Math.floor(rand() * orgSeed.coupons.length)] : null;
      const statusRoll = rand();
      const status =
        statusRoll < 0.04
          ? "CANCELLED"
          : statusRoll < 0.08
            ? "REFUNDED"
            : statusRoll < 0.11
              ? "PARTIAL_REFUND"
              : "COMPLETED";
      const totalCents = (650 + Math.floor(rand() * 4600)) * 100;
      const refundCents =
        status === "REFUNDED" ? totalCents : status === "PARTIAL_REFUND" ? Math.round(totalCents * 0.4) : 0;

      const order = await db.order.create({
        data: {
          orgId: orgSeed.org.id,
          externalId: `${orgSeed.prefix}-${orderIndex++}`,
          orderDate: d(age, 9 + Math.floor(rand() * 12)),
          customerName: orgSeed.names[i % orgSeed.names.length],
          totalCents,
          refundCents,
          status,
          couponCode,
        },
      });

      const decision = attributeOrder(
        {
          externalId: order.externalId,
          orderDate: order.orderDate,
          status,
          totalCents,
          refundCents,
          couponCode,
        },
        coupons,
        clicks,
      );

      if (decision) {
        await db.attribution.create({
          data: {
            orderId: order.id,
            bookingId: decision.bookingId,
            method: decision.method,
            ruleVersion: ATTRIBUTION_RULE_VERSION,
            attributedRevenueCents: decision.attributedRevenueCents,
            clickId: decision.clickId ?? null,
          },
        });
        attributed += 1;
      }
    }

    stats[orgSeed.org.id] = { imported: orgSeed.count, attributed };
  }

  // Shortlists for the brand org
  for (const key of ["beza", "dawit", "meron"] as const) {
    await db.shortlist.create({
      data: { orgId: ethiofresh.id, creatorId: creators[key].id },
    });
  }

  await db.importBatch.create({
    data: {
      orgId: ethiofresh.id,
      filename: "ethiofresh_shop_orders.csv",
      rows: stats[ethiofresh.id].imported,
      imported: stats[ethiofresh.id].imported,
      skipped: 0,
      attributed: stats[ethiofresh.id].attributed,
      errors: null,
    },
  });

  await db.importBatch.create({
    data: {
      orgId: sheba.id,
      filename: "sheba_holiday_orders.csv",
      rows: stats[sheba.id].imported,
      imported: stats[sheba.id].imported,
      skipped: 0,
      attributed: stats[sheba.id].attributed,
      errors: null,
    },
  });

  await db.auditLog.createMany({
    data: [
      {
        actorId: admin.id,
        actorName: "Rahel Admin",
        action: "CREATOR_VERIFIED",
        entity: "CreatorProfile",
        entityId: creators.beza.id,
        detail: "Identity documents and audience screenshots approved.",
        createdAt: d(-32),
      },
      {
        actorId: brandUser.id,
        actorName: "Nahom Tesfaye",
        action: "CAMPAIGN_CREATED",
        entity: "Campaign",
        entityId: campaign1.id,
        detail: "Holiday Juice Launch created with ETB 450,000 budget.",
        createdAt: d(-20),
      },
      {
        actorId: brandUser.id,
        actorName: "Nahom Tesfaye",
        action: "ORDERS_IMPORTED",
        entity: "ImportBatch",
        entityId: ethiofresh.id,
        detail: `${stats[ethiofresh.id].imported} orders imported, ${stats[ethiofresh.id].attributed} attributed.`,
        createdAt: d(-2),
      },
      {
        actorId: admin.id,
        actorName: "Rahel Admin",
        action: "VERIFICATION_SUBMITTED",
        entity: "CreatorProfile",
        entityId: creators.abel.id,
        detail: "Awaiting review of identity and audience screenshots.",
        createdAt: d(-3),
      },
    ],
  });

  const notifications = [
    {
      userId: brandUser.id,
      title: "New deliverable submitted",
      body: "Beza Tesfaye submitted the holiday juice reel for review.",
      href: `/bookings/${bookings.b1.id}`,
    },
    {
      userId: brandUser.id,
      title: "Counter offer received",
      body: "Meron Haile proposed a counter offer on the Genfo & Honey campaign.",
      href: `/bookings/${bookings.b6.id}`,
    },
    {
      userId: brandUser.id,
      title: "Orders imported",
      body: `${stats[ethiofresh.id].imported} orders imported and attributed.`,
      href: "/attribution",
    },
    {
      userId: creators.beza.userId,
      title: "Deposit marked as paid",
      body: "EthioFresh Foods marked your ETB 12,500 deposit as paid.",
      href: `/bookings/${bookings.b1.id}`,
    },
    {
      userId: creators.hana.userId,
      title: "Reel approved",
      body: "Your holiday reel was approved by EthioFresh Foods.",
      href: `/bookings/${bookings.b2.id}`,
    },
    {
      userId: admin.id,
      title: "2 creators awaiting verification",
      body: "Abel Tadesse and Lidiya Solomon have submitted verification requests.",
      href: "/admin/verification",
    },
  ];

  await db.notification.createMany({ data: notifications });

  console.log("Seed complete");
  console.log("  Brands: brand@ethiofresh.et / brand@sheba.et");
  console.log("  Creator: beza@creatorbridge.et");
  console.log("  Admin: admin@creatorbridge.et");
  console.log("  Password (all): demo1234");
  console.log(
    `  Attributed orders: EthioFresh ${stats[ethiofresh.id].attributed}/${stats[ethiofresh.id].imported}, Sheba ${stats[sheba.id].attributed}/${stats[sheba.id].imported}`,
  );
}

main()
  .then(async () => {
    await db.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await db.$disconnect();
    process.exit(1);
  });
