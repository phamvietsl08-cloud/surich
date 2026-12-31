import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";

const prisma = new PrismaClient();

interface SeedWord {
  text: string;
  phonetic: string;
  emoji: string;
  bg1: string;
  bg2: string;
  accent: string;
}

interface SeedLesson {
  title: string;
  subtitle: string;
  iconEmoji: string;
  iconBg1: string;
  iconBg2: string;
  words: SeedWord[];
  externalLinks: { label: string; url: string }[];
}

function createLogoSvg(title: string, emoji: string, c1: string, c2: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="100%" stop-color="${c2}"/>
    </linearGradient>
  </defs>
  <rect width="200" height="200" rx="44" fill="url(#g)"/>
  <circle cx="100" cy="94" r="68" fill="#ffffff" fill-opacity="0.94"/>
  <circle cx="100" cy="94" r="59" fill="none" stroke="${c1}" stroke-width="4" stroke-dasharray="9 6" stroke-opacity="0.75"/>
  <text x="100" y="98" text-anchor="middle" dominant-baseline="central" font-size="64">${emoji}</text>
  <rect x="34" y="160" width="132" height="24" rx="12" fill="#ffffff" fill-opacity="0.95"/>
  <text x="100" y="173" text-anchor="middle" dominant-baseline="central" font-family="Segoe UI, Arial, sans-serif" font-weight="800" font-size="12" fill="#1e293b" letter-spacing="1">${title}</text>
</svg>`;
}

function createWordSvg(word: SeedWord): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 420">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${word.bg1}"/>
      <stop offset="100%" stop-color="${word.bg2}"/>
    </linearGradient>
    <filter id="shadow" x="-15%" y="-15%" width="130%" height="130%">
      <feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="${word.accent}" flood-opacity="0.22"/>
    </filter>
  </defs>
  <rect width="600" height="420" rx="36" fill="url(#bg)"/>
  <circle cx="88" cy="76" r="46" fill="#ffffff" fill-opacity="0.45"/>
  <circle cx="520" cy="340" r="64" fill="#ffffff" fill-opacity="0.38"/>
  <circle cx="496" cy="84" r="22" fill="${word.accent}" fill-opacity="0.18"/>
  <circle cx="106" cy="342" r="28" fill="${word.accent}" fill-opacity="0.14"/>
  <circle cx="300" cy="210" r="132" fill="#ffffff" filter="url(#shadow)"/>
  <circle cx="300" cy="210" r="118" fill="${word.bg1}" fill-opacity="0.45"/>
  <text x="300" y="218" text-anchor="middle" dominant-baseline="central" font-size="136">${word.emoji}</text>
</svg>`;
}

function slugifyFile(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

const LITTLE_BEES_LESSONS: SeedLesson[] = [
  {
    title: "Lesson 1",
    subtitle: "Cute Animals",
    iconEmoji: "🐦",
    iconBg1: "#38bdf8",
    iconBg2: "#6366f1",
    words: [
      { text: "Bird", phonetic: "/bɜːrd/", emoji: "🐦", bg1: "#e0f2fe", bg2: "#bae6fd", accent: "#0284c7" },
      { text: "Cat", phonetic: "/kæt/", emoji: "🐱", bg1: "#fef3c7", bg2: "#fde68a", accent: "#d97706" },
      { text: "Dog", phonetic: "/dɔːɡ/", emoji: "🐶", bg1: "#ffedd5", bg2: "#fed7aa", accent: "#ea580c" },
      { text: "Fish", phonetic: "/fɪʃ/", emoji: "🐠", bg1: "#cffafe", bg2: "#a5f3fc", accent: "#0891b2" },
      { text: "Duck", phonetic: "/dʌk/", emoji: "🦆", bg1: "#ecfccb", bg2: "#d9f99d", accent: "#65a30d" },
    ],
    externalLinks: [
      { label: "Trò chơi ghép hình động vật vui nhộn trên Wordwall", url: "https://wordwall.net/community?query=preschool+animals" },
      { label: "Nghe chỉ sách và xem video level Little K 15 - 30 phút", url: "https://www.youtube.com/results?search_query=super+simple+songs+animals" },
    ],
  },
  {
    title: "Lesson 2",
    subtitle: "My Body",
    iconEmoji: "🖐️",
    iconBg1: "#fb923c",
    iconBg2: "#f43f5e",
    words: [
      { text: "Finger", phonetic: "/ˈfɪŋ.ɡər/", emoji: "☝️", bg1: "#ffe4e6", bg2: "#fecdd3", accent: "#e11d48" },
      { text: "Hand", phonetic: "/hænd/", emoji: "🖐️", bg1: "#ffedd5", bg2: "#fed7aa", accent: "#ea580c" },
      { text: "Eyes", phonetic: "/aɪz/", emoji: "👀", bg1: "#e0e7ff", bg2: "#c7d2fe", accent: "#4f46e5" },
      { text: "Nose", phonetic: "/noʊz/", emoji: "👃", bg1: "#fef3c7", bg2: "#fde68a", accent: "#d97706" },
      { text: "Face", phonetic: "/feɪs/", emoji: "😊", bg1: "#dcfce7", bg2: "#bbf7d0", accent: "#16a34a" },
    ],
    externalLinks: [
      { label: "Bài hát Head Shoulders Knees and Toes", url: "https://www.youtube.com/results?search_query=head+shoulders+knees+and+toes+kids" },
      { label: "Bài tập nối bộ phận cơ thể", url: "https://wordwall.net/community?query=body+parts+kids" },
    ],
  },
  {
    title: "Lesson 3",
    subtitle: "Yummy Fruits",
    iconEmoji: "🍎",
    iconBg1: "#f43f5e",
    iconBg2: "#fb7185",
    words: [
      { text: "Apple", phonetic: "/ˈæp.əl/", emoji: "🍎", bg1: "#fee2e2", bg2: "#fecaca", accent: "#dc2626" },
      { text: "Banana", phonetic: "/bəˈnæn.ə/", emoji: "🍌", bg1: "#fef9c3", bg2: "#fef08a", accent: "#ca8a04" },
      { text: "Orange", phonetic: "/ˈɔːr.ɪndʒ/", emoji: "🍊", bg1: "#ffedd5", bg2: "#fed7aa", accent: "#ea580c" },
      { text: "Grapes", phonetic: "/ɡreɪps/", emoji: "🍇", bg1: "#f3e8ff", bg2: "#e9d5ff", accent: "#9333ea" },
      { text: "Strawberry", phonetic: "/ˈstrɔː.ber.i/", emoji: "🍓", bg1: "#ffe4e6", bg2: "#fecdd3", accent: "#e11d48" },
    ],
    externalLinks: [
      { label: "Trò chơi chọn trái cây đúng tên", url: "https://wordwall.net/community?query=fruits+preschool" },
    ],
  },
  {
    title: "Lesson 4",
    subtitle: "Rainbow Colors",
    iconEmoji: "🌈",
    iconBg1: "#a855f7",
    iconBg2: "#ec4899",
    words: [
      { text: "Red", phonetic: "/red/", emoji: "🔴", bg1: "#fee2e2", bg2: "#fecaca", accent: "#dc2626" },
      { text: "Blue", phonetic: "/bluː/", emoji: "🔵", bg1: "#dbeafe", bg2: "#bfdbfe", accent: "#2563eb" },
      { text: "Yellow", phonetic: "/ˈjel.oʊ/", emoji: "🟡", bg1: "#fef9c3", bg2: "#fef08a", accent: "#ca8a04" },
      { text: "Green", phonetic: "/ɡriːn/", emoji: "🟢", bg1: "#dcfce7", bg2: "#bbf7d0", accent: "#16a34a" },
      { text: "Purple", phonetic: "/ˈpɜːr.pəl/", emoji: "🟣", bg1: "#f3e8ff", bg2: "#e9d5ff", accent: "#9333ea" },
    ],
    externalLinks: [
      { label: "Bài hát Rainbow Colors Song cho bé", url: "https://www.youtube.com/results?search_query=rainbow+colors+song+preschool" },
    ],
  },
  {
    title: "Lesson 5",
    subtitle: "Sky & Weather",
    iconEmoji: "☀️",
    iconBg1: "#f59e0b",
    iconBg2: "#eab308",
    words: [
      { text: "Sun", phonetic: "/sʌn/", emoji: "☀️", bg1: "#fef3c7", bg2: "#fde68a", accent: "#d97706" },
      { text: "Moon", phonetic: "/muːn/", emoji: "🌙", bg1: "#e0e7ff", bg2: "#c7d2fe", accent: "#4f46e5" },
      { text: "Star", phonetic: "/stɑːr/", emoji: "⭐", bg1: "#fef9c3", bg2: "#fef08a", accent: "#ca8a04" },
      { text: "Cloud", phonetic: "/klaʊd/", emoji: "☁️", bg1: "#f1f5f9", bg2: "#e2e8f0", accent: "#475569" },
      { text: "Rain", phonetic: "/reɪn/", emoji: "🌧️", bg1: "#e0f2fe", bg2: "#bae6fd", accent: "#0284c7" },
    ],
    externalLinks: [
      { label: "Xem video How's The Weather", url: "https://www.youtube.com/results?search_query=hows+the+weather+super+simple" },
    ],
  },
  {
    title: "Lesson 6",
    subtitle: "Fun Vehicles",
    iconEmoji: "🚗",
    iconBg1: "#0ea5e9",
    iconBg2: "#06b6d4",
    words: [
      { text: "Car", phonetic: "/kɑːr/", emoji: "🚗", bg1: "#fee2e2", bg2: "#fecaca", accent: "#dc2626" },
      { text: "Bus", phonetic: "/bʌs/", emoji: "🚌", bg1: "#fef9c3", bg2: "#fef08a", accent: "#ca8a04" },
      { text: "Train", phonetic: "/treɪn/", emoji: "🚂", bg1: "#dcfce7", bg2: "#bbf7d0", accent: "#16a34a" },
      { text: "Bike", phonetic: "/baɪk/", emoji: "🚲", bg1: "#dbeafe", bg2: "#bfdbfe", accent: "#2563eb" },
      { text: "Boat", phonetic: "/boʊt/", emoji: "⛵", bg1: "#cffafe", bg2: "#a5f3fc", accent: "#0891b2" },
    ],
    externalLinks: [
      { label: "Bài hát The Wheels on the Bus", url: "https://www.youtube.com/results?search_query=wheels+on+the+bus+kids" },
    ],
  },
  {
    title: "Lesson 7",
    subtitle: "My Family",
    iconEmoji: "👨‍👩‍👧",
    iconBg1: "#ec4899",
    iconBg2: "#f43f5e",
    words: [
      { text: "Mom", phonetic: "/mɑːm/", emoji: "👩", bg1: "#fce7f3", bg2: "#fbcfe8", accent: "#db2777" },
      { text: "Dad", phonetic: "/dæd/", emoji: "👨", bg1: "#dbeafe", bg2: "#bfdbfe", accent: "#2563eb" },
      { text: "Baby", phonetic: "/ˈbeɪ.bi/", emoji: "👶", bg1: "#fef3c7", bg2: "#fde68a", accent: "#d97706" },
      { text: "Sister", phonetic: "/ˈsɪs.tər/", emoji: "👧", bg1: "#f3e8ff", bg2: "#e9d5ff", accent: "#9333ea" },
      { text: "Brother", phonetic: "/ˈbrʌð.ər/", emoji: "👦", bg1: "#dcfce7", bg2: "#bbf7d0", accent: "#16a34a" },
    ],
    externalLinks: [
      { label: "Bài hát Finger Family vui nhộn", url: "https://www.youtube.com/results?search_query=finger+family+song" },
    ],
  },
  {
    title: "Lesson 8",
    subtitle: "School Time",
    iconEmoji: "🎒",
    iconBg1: "#22c55e",
    iconBg2: "#10b981",
    words: [
      { text: "Book", phonetic: "/bʊk/", emoji: "📖", bg1: "#dbeafe", bg2: "#bfdbfe", accent: "#2563eb" },
      { text: "Pencil", phonetic: "/ˈpen.səl/", emoji: "✏️", bg1: "#fef9c3", bg2: "#fef08a", accent: "#ca8a04" },
      { text: "Bag", phonetic: "/bæɡ/", emoji: "🎒", bg1: "#fee2e2", bg2: "#fecaca", accent: "#dc2626" },
      { text: "Crayon", phonetic: "/ˈkreɪ.ɑːn/", emoji: "🖍️", bg1: "#ffedd5", bg2: "#fed7aa", accent: "#ea580c" },
      { text: "Desk", phonetic: "/desk/", emoji: "🪑", bg1: "#dcfce7", bg2: "#bbf7d0", accent: "#16a34a" },
    ],
    externalLinks: [
      { label: "Ôn tập đồ dùng học tập qua trò chơi", url: "https://wordwall.net/community?query=school+supplies+kids" },
    ],
  },
  {
    title: "Lesson 9",
    subtitle: "Favorite Toys",
    iconEmoji: "🧸",
    iconBg1: "#8b5cf6",
    iconBg2: "#6366f1",
    words: [
      { text: "Ball", phonetic: "/bɔːl/", emoji: "⚽", bg1: "#dcfce7", bg2: "#bbf7d0", accent: "#16a34a" },
      { text: "Teddy", phonetic: "/ˈted.i/", emoji: "🧸", bg1: "#ffedd5", bg2: "#fed7aa", accent: "#c2410c" },
      { text: "Kite", phonetic: "/kaɪt/", emoji: "🪁", bg1: "#e0f2fe", bg2: "#bae6fd", accent: "#0284c7" },
      { text: "Robot", phonetic: "/ˈroʊ.bɑːt/", emoji: "🤖", bg1: "#f1f5f9", bg2: "#cbd5e1", accent: "#475569" },
      { text: "Balloon", phonetic: "/bəˈluːn/", emoji: "🎈", bg1: "#ffe4e6", bg2: "#fecdd3", accent: "#e11d48" },
    ],
    externalLinks: [
      { label: "Bài tập ghép từ chủ đề Đồ chơi", url: "https://wordwall.net/community?query=toys+vocabulary+kids" },
    ],
  },
  {
    title: "Lesson 10",
    subtitle: "Numbers 1 - 5",
    iconEmoji: "🔢",
    iconBg1: "#14b8a6",
    iconBg2: "#0ea5e9",
    words: [
      { text: "One", phonetic: "/wʌn/", emoji: "1️⃣", bg1: "#dbeafe", bg2: "#bfdbfe", accent: "#2563eb" },
      { text: "Two", phonetic: "/tuː/", emoji: "2️⃣", bg1: "#dcfce7", bg2: "#bbf7d0", accent: "#16a34a" },
      { text: "Three", phonetic: "/θriː/", emoji: "3️⃣", bg1: "#fef9c3", bg2: "#fef08a", accent: "#ca8a04" },
      { text: "Four", phonetic: "/fɔːr/", emoji: "4️⃣", bg1: "#ffedd5", bg2: "#fed7aa", accent: "#ea580c" },
      { text: "Five", phonetic: "/faɪv/", emoji: "5️⃣", bg1: "#f3e8ff", bg2: "#e9d5ff", accent: "#9333ea" },
    ],
    externalLinks: [
      { label: "Đếm số cùng bé 1 - 10", url: "https://www.youtube.com/results?search_query=counting+1+to+10+preschool" },
    ],
  },
  {
    title: "Lesson 11",
    subtitle: "Happy Shapes",
    iconEmoji: "🔷",
    iconBg1: "#6366f1",
    iconBg2: "#a855f7",
    words: [
      { text: "Circle", phonetic: "/ˈsɜːr.kəl/", emoji: "🟠", bg1: "#ffedd5", bg2: "#fed7aa", accent: "#ea580c" },
      { text: "Square", phonetic: "/skwer/", emoji: "🟦", bg1: "#dbeafe", bg2: "#bfdbfe", accent: "#2563eb" },
      { text: "Triangle", phonetic: "/ˈtraɪ.æŋ.ɡəl/", emoji: "🔺", bg1: "#fee2e2", bg2: "#fecaca", accent: "#dc2626" },
      { text: "Heart", phonetic: "/hɑːrt/", emoji: "❤️", bg1: "#ffe4e6", bg2: "#fecdd3", accent: "#e11d48" },
      { text: "Diamond", phonetic: "/ˈdaɪ.mənd/", emoji: "💎", bg1: "#cffafe", bg2: "#a5f3fc", accent: "#0891b2" },
    ],
    externalLinks: [
      { label: "Nhận diện hình khối cơ bản", url: "https://wordwall.net/community?query=shapes+preschool" },
    ],
  },
  {
    title: "Lesson 12",
    subtitle: "Nature & Garden",
    iconEmoji: "🌻",
    iconBg1: "#84cc16",
    iconBg2: "#22c55e",
    words: [
      { text: "Flower", phonetic: "/ˈflaʊ.ər/", emoji: "🌻", bg1: "#fef9c3", bg2: "#fef08a", accent: "#ca8a04" },
      { text: "Tree", phonetic: "/triː/", emoji: "🌳", bg1: "#dcfce7", bg2: "#bbf7d0", accent: "#16a34a" },
      { text: "Bee", phonetic: "/biː/", emoji: "🐝", bg1: "#fef3c7", bg2: "#fde68a", accent: "#d97706" },
      { text: "Butterfly", phonetic: "/ˈbʌt.ər.flaɪ/", emoji: "🦋", bg1: "#e0f2fe", bg2: "#bae6fd", accent: "#0284c7" },
      { text: "Leaf", phonetic: "/liːf/", emoji: "🍃", bg1: "#ecfccb", bg2: "#d9f99d", accent: "#65a30d" },
    ],
    externalLinks: [
      { label: "Nghe kể chuyện khu vườn mùa xuân", url: "https://www.youtube.com/results?search_query=garden+nature+english+story+kids" },
    ],
  },
];

async function main() {
  try {
    const logosDir = path.join(process.cwd(), "public", "images", "logos");
    const wordsDir = path.join(process.cwd(), "public", "images", "words");
    const iconsDir = path.join(process.cwd(), "public", "images", "lessons");

    if (!fs.existsSync(path.join(wordsDir, "bird.svg"))) {
      console.log("Generating crisp local SVG artwork...");
      for (const dir of [logosDir, wordsDir, iconsDir]) {
        fs.mkdirSync(dir, { recursive: true });
      }

      fs.writeFileSync(
        path.join(logosDir, "little-bees.svg"),
        createLogoSvg("LITTLE BEES", "🐝", "#38bdf8", "#6366f1")
      );
      fs.writeFileSync(
        path.join(logosDir, "sunny-kids.svg"),
        createLogoSvg("SUNNY KIDS", "☀️", "#f59e0b", "#f43f5e")
      );

      for (let i = 0; i < LITTLE_BEES_LESSONS.length; i++) {
        const lesson = LITTLE_BEES_LESSONS[i];
        const iconName = `lesson-${i + 1}.svg`;
        fs.writeFileSync(
          path.join(iconsDir, iconName),
          createLogoSvg(`LESSON ${i + 1}`, lesson.iconEmoji, lesson.iconBg1, lesson.iconBg2)
        );
        for (const w of lesson.words) {
          const wordFile = `${slugifyFile(w.text)}.svg`;
          fs.writeFileSync(path.join(wordsDir, wordFile), createWordSvg(w));
        }
      }
    }
  } catch {
    // Public directory may be read-only on serverless environments; static SVGs are already committed
  }

  const existingApps = await prisma.classroomApp.count();
  if (existingApps > 0) {
    // Upgrade legacy default SVG logo to Surich English logo without touching custom uploads
    await prisma.classroomApp.updateMany({
      where: { logoPath: "/images/logos/little-bees.svg" },
      data: { logoPath: "/images/logos/surich-english.jpg" },
    });
    console.log("Database already initialized. Skipping starter seed.");
    return;
  }

  console.log("Seeding database...");

  // 1. Classrooms (Multi-tenant apps)
  const littleBees = await prisma.classroomApp.upsert({
    where: { slug: "little-bees" },
    update: {},
    create: {
      slug: "little-bees",
      name: "Little Bees",
      tagline: "Your Path to Success — Interactive AI-powered English learning portal",
      logoPath: "/images/logos/surich-english.jpg",
      accentColor: "#22c55e",
    },
  });

  const sunnyKids = await prisma.classroomApp.upsert({
    where: { slug: "sunny-kids" },
    update: {},
    create: {
      slug: "sunny-kids",
      name: "Sunny Kids",
      tagline: "Fun English Adventures for Preschoolers",
      logoPath: "/images/logos/sunny-kids.svg",
      accentColor: "#f59e0b",
    },
  });

  // 2. Users (Super Admin, Admins, Students)
  const studentPass = await bcrypt.hash("123456", 10);
  const adminPass = await bcrypt.hash("admin123", 10);
  const superPass = await bcrypt.hash("super123", 10);

  await prisma.user.upsert({
    where: { accountId: "superadmin" },
    update: {},
    create: {
      accountId: "superadmin",
      email: "superadmin@littlek.edu",
      displayName: "Platform Super Admin",
      passwordHash: superPass,
      role: "SUPERADMIN",
      appId: null,
    },
  });

  await prisma.user.upsert({
    where: { accountId: "teacher1" },
    update: {},
    create: {
      accountId: "teacher1",
      email: "teacher@littlebees.edu",
      displayName: "Ms. Sarah (Little Bees)",
      passwordHash: adminPass,
      role: "ADMIN",
      appId: littleBees.id,
    },
  });

  await prisma.user.upsert({
    where: { accountId: "teacher2" },
    update: {},
    create: {
      accountId: "teacher2",
      email: "teacher@sunnykids.edu",
      displayName: "Mr. Tom (Sunny Kids)",
      passwordHash: adminPass,
      role: "ADMIN",
      appId: sunnyKids.id,
    },
  });

  const demoStudent = await prisma.user.upsert({
    where: { accountId: "demolittlek" },
    update: {},
    create: {
      accountId: "demolittlek",
      email: "demo@littlebees.edu",
      displayName: "demolittlek",
      passwordHash: studentPass,
      role: "STUDENT",
      appId: littleBees.id,
    },
  });

  await prisma.user.upsert({
    where: { accountId: "mia2026" },
    update: {},
    create: {
      accountId: "mia2026",
      email: "mia@littlebees.edu",
      displayName: "Mia Nguyen",
      passwordHash: studentPass,
      role: "STUDENT",
      appId: littleBees.id,
    },
  });

  await prisma.user.upsert({
    where: { accountId: "sunny1" },
    update: {},
    create: {
      accountId: "sunny1",
      email: "leo@sunnykids.edu",
      displayName: "Leo Tran",
      passwordHash: studentPass,
      role: "STUDENT",
      appId: sunnyKids.id,
    },
  });

  // 3. Seed Lessons for Little Bees (only if none exist yet)
  const existingCount = await prisma.lesson.count({ where: { appId: littleBees.id } });
  const createdLessons: { id: string; sortOrder: number; wordIds: string[]; linkIds: string[] }[] = [];

  if (existingCount === 0) {
    for (let i = 0; i < LITTLE_BEES_LESSONS.length; i++) {
      const def = LITTLE_BEES_LESSONS[i];
      const lesson = await prisma.lesson.create({
        data: {
          appId: littleBees.id,
          title: def.title,
          subtitle: def.subtitle,
          icon: `/images/lessons/lesson-${i + 1}.svg`,
          sortOrder: i + 1,
          words: {
            create: def.words.map((w, idx) => ({
              text: w.text,
              phonetic: w.phonetic,
              image: `/images/words/${slugifyFile(w.text)}.svg`,
              sortOrder: idx + 1,
            })),
          },
          externalLinks: {
            create: def.externalLinks.map((l, idx) => ({
              label: l.label,
              url: l.url,
              sortOrder: idx + 1,
            })),
          },
        },
        include: { words: true, externalLinks: true },
      });
      createdLessons.push({
        id: lesson.id,
        sortOrder: lesson.sortOrder,
        wordIds: lesson.words.map((w) => w.id),
        linkIds: lesson.externalLinks.map((l) => l.id),
      });
    }

    // Seed realistic initial progress for demolittlek across Lessons 1, 2, 3, 8
    const l1 = createdLessons.find((l) => l.sortOrder === 1);
    const l2 = createdLessons.find((l) => l.sortOrder === 2);
    const l3 = createdLessons.find((l) => l.sortOrder === 3);
    const l8 = createdLessons.find((l) => l.sortOrder === 8);

    if (l1) {
      const stars: Record<string, number> = {};
      const scores: Record<string, number> = {};
      l1.wordIds.forEach((id, idx) => {
        stars[id] = idx % 2 === 0 ? 5 : 4;
        scores[id] = idx % 2 === 0 ? 95 : 84;
      });
      await prisma.userProgress.create({
        data: {
          userId: demoStudent.id,
          lessonId: l1.id,
          learnIndex: l1.wordIds.length,
          p2Stars: JSON.stringify(stars),
          p2Scores: JSON.stringify(scores),
          p3Score: 80,
          p3Correct: 4,
          p3Completed: true,
          p4LinksCount: 1,
          p4OpenedIds: JSON.stringify([l1.linkIds[0]]),
        },
      });
    }

    if (l2) {
      await prisma.userProgress.create({
        data: {
          userId: demoStudent.id,
          lessonId: l2.id,
          learnIndex: 3,
          p2Stars: JSON.stringify({ [l2.wordIds[0]]: 4, [l2.wordIds[1]]: 3 }),
          p2Scores: JSON.stringify({ [l2.wordIds[0]]: 82, [l2.wordIds[1]]: 68 }),
          p3Score: 0,
          p3Correct: 0,
          p3Completed: false,
          p4LinksCount: 0,
          p4OpenedIds: "[]",
        },
      });
    }

    if (l3) {
      await prisma.userProgress.create({
        data: {
          userId: demoStudent.id,
          lessonId: l3.id,
          learnIndex: 5,
          p2Stars: JSON.stringify({ [l3.wordIds[0]]: 5 }),
          p2Scores: JSON.stringify({ [l3.wordIds[0]]: 96 }),
          p3Score: 40,
          p3Correct: 2,
          p3Completed: false,
          p4LinksCount: 0,
          p4OpenedIds: "[]",
        },
      });
    }

    if (l8) {
      const stars: Record<string, number> = {};
      const scores: Record<string, number> = {};
      l8.wordIds.forEach((id) => {
        stars[id] = 5;
        scores[id] = 96;
      });
      await prisma.userProgress.create({
        data: {
          userId: demoStudent.id,
          lessonId: l8.id,
          learnIndex: l8.wordIds.length,
          p2Stars: JSON.stringify(stars),
          p2Scores: JSON.stringify(scores),
          p3Score: 100,
          p3Correct: l8.wordIds.length,
          p3Completed: true,
          p4LinksCount: l8.linkIds.length,
          p4OpenedIds: JSON.stringify(l8.linkIds),
        },
      });
    }
  }

  // Seed 3 starter lessons for Sunny Kids so multi-tenant switching shines too
  const sunnyCount = await prisma.lesson.count({ where: { appId: sunnyKids.id } });
  if (sunnyCount === 0) {
    for (let i = 0; i < 3; i++) {
      const def = LITTLE_BEES_LESSONS[i];
      await prisma.lesson.create({
        data: {
          appId: sunnyKids.id,
          title: def.title,
          subtitle: def.subtitle,
          icon: `/images/lessons/lesson-${i + 1}.svg`,
          sortOrder: i + 1,
          words: {
            create: def.words.map((w, idx) => ({
              text: w.text,
              phonetic: w.phonetic,
              image: `/images/words/${slugifyFile(w.text)}.svg`,
              sortOrder: idx + 1,
            })),
          },
          externalLinks: {
            create: def.externalLinks.map((l, idx) => ({
              label: l.label,
              url: l.url,
              sortOrder: idx + 1,
            })),
          },
        },
      });
    }
  }

  console.log("Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
