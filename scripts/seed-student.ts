import "dotenv/config";
import bcrypt from "bcrypt";
import { prisma } from "@/lib/prisma";
import type { Subject } from "@/generated/prisma";

async function main() {
  // ---------- LOGINS ----------
  const teacherUsername = "teacher1";
  const teacherPassword = "Teacher@12345";

  const studentUsername = "student1";
  const studentPassword = "Student@12345";

  // ---------- CLASS ----------
  const className = "Grade 5A";
  const cls = await prisma.class.upsert({
    where: { name: className },
    update: { grade: 5 },
    create: { name: className, grade: 5 },
  });

  // ---------- TEACHER USER + PROFILE ----------
  const teacherHash = await bcrypt.hash(teacherPassword, 10);

  const teacherUser = await prisma.user.upsert({
    where: { username: teacherUsername },
    update: {},
    create: {
      username: teacherUsername,
      passwordHash: teacherHash,
      role: "TEACHER",
    },
  });

  await prisma.teacher.upsert({
    where: { userId: teacherUser.id },
    update: { fullName: "Mr. Test Teacher", classId: cls.id },
    create: {
      fullName: "Mr. Test Teacher",
      classId: cls.id,
      userId: teacherUser.id,
    },
  });

  // ---------- STUDENT USER + PROFILE ----------
  const studentHash = await bcrypt.hash(studentPassword, 10);

  const studentUser = await prisma.user.upsert({
    where: { username: studentUsername },
    update: {},
    create: {
      username: studentUsername,
      passwordHash: studentHash,
      role: "STUDENT",
    },
  });

  const student = await prisma.student.upsert({
    where: { userId: studentUser.id },
    update: {
      classId: cls.id,
      grade: 5,
      firstName: "Tinaye",
      lastName: "Learner",
      studentId: "S-0001",
      uniqueId: "MMPS-0001",
      homeAddressLine1: "House 123",
      homeAddressLine2: "Street Name (optional)",
      cityOrVillage: "Mafidi",
      district: "District (placeholder)",
      province: "Province (placeholder)",
    },
    create: {
      userId: studentUser.id,
      classId: cls.id,
      grade: 5,
      firstName: "Tinaye",
      lastName: "Learner",
      studentId: "S-0001",
      uniqueId: "MMPS-0001",
      homeAddressLine1: "House 123",
      homeAddressLine2: "Street Name (optional)",
      cityOrVillage: "Mafidi",
      district: "District (placeholder)",
      province: "Province (placeholder)",
    },
  });

  // ---------- RESULTS ----------
  const subjects: Subject[] = [
    "MATHEMATICS",
    "ENGLISH_LANGUAGE",
    "INDIGENOUS_LANGUAGE",
    "SCIENCE_AND_TECHNOLOGY",
    "SOCIAL_SCIENCE",
    "PHYSICAL_EDUCATION_AND_ARTS",
  ];

  for (const subject of subjects) {
    await prisma.resultRow.upsert({
      where: {
        studentId_subject: {
          studentId: student.id,
          subject,
        },
      },
update: {
  term1: "70",
  term2: "75",
  term3: "80",
  term1Position: 5,
  term2Position: 4,
  term3Position: 3,
},
create: {
  studentId: student.id,
  subject,
  term1: "70",
  term2: "75",
  term3: "80",
  term1Position: 5,
  term2Position: 4,
  term3Position: 3,
},

    });
  }

  // ---------- ADMIN (for news/announcements) ----------
  const adminUser = await prisma.user.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      username: "admin",
      passwordHash: await bcrypt.hash("Admin@12345", 10),
      role: "ADMIN",
    },
  });

  await prisma.announcement.create({
    data: {
      title: "Term Opening Notice",
      body: "School opens on Monday. Please ensure uniforms and stationery are ready.",
      createdById: adminUser.id,
    },
  });

  await prisma.news.create({
    data: {
      title: "Sports Day Preparations",
      body: "Learners participating in events should attend practice sessions after class.",
      createdById: adminUser.id,
    },
  });

  console.log("✅ Seed complete.");
  console.log("Teacher login:", teacherUsername, teacherPassword);
  console.log("Student login:", studentUsername, studentPassword);
  console.log("Student uniqueId:", "MMPS-0001");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
