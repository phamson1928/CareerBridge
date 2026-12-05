import { PrismaPg } from '@prisma/adapter-pg';
import { EvaluationType, PrismaClient } from '../src/generated/prisma/client';
import { companiesData } from './seed-data/companies.data';
import { internshipsData } from './seed-data/internships.data';
import { applicationsData } from './seed-data/applications.data';
import { placementsData } from './seed-data/placements.data';
import { supportRequestsData } from './seed-data/interactions.data';
import {
  DAY_MS,
  SEED_REFERENCE_DATE,
  buildSemestersSeedData,
  computeSeedDeltaDays,
  shiftOptionalSeedDate,
  shiftSeedDate,
} from './seed-date-shift';

async function loadEnvIfAvailable(): Promise<void> {
  try {
    await import('dotenv/config');
  } catch {
    // Production Docker images (--omit=dev) inject env vars directly without dotenv.
  }
}

function parseCliOptions(argv: string[]) {
  const nowArg = argv.find((arg) => arg.startsWith('--now='));
  const dryRun = argv.includes('--dry-run');
  const now = nowArg
    ? new Date(`${nowArg.slice('--now='.length)}T00:00:00.000Z`)
    : new Date();

  if (Number.isNaN(now.getTime())) {
    throw new Error(`Invalid --now date argument: ${nowArg}`);
  }

  return { now, dryRun };
}

async function main() {
  await loadEnvIfAvailable();
  const { now, dryRun } = parseCliOptions(process.argv.slice(2));
  const deltaDays = computeSeedDeltaDays(now);
  const semesters = buildSemestersSeedData(deltaDays);

  console.log('🔄 CareerBridge Seed Date Refresh');
  console.log(
    `   Reference date : ${SEED_REFERENCE_DATE.toISOString().slice(0, 10)}`,
  );
  console.log(`   Target now     : ${now.toISOString().slice(0, 10)}`);
  console.log(
    `   Shift delta    : ${deltaDays >= 0 ? '+' : ''}${deltaDays} days`,
  );
  if (dryRun) {
    console.log(
      '   Mode           : DRY RUN (no database changes will be written)',
    );
    for (const s of semesters) {
      console.log(
        `   - [${s.status}] ${s.name}: ${s.startDate.toISOString().slice(0, 10)} -> ${s.endDate.toISOString().slice(0, 10)}`,
      );
    }
    return;
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL must be set before refreshing seed dates');
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });

  try {
    const counts = {
      semesters: 0,
      companies: 0,
      internships: 0,
      applications: 0,
      interviews: 0,
      placements: 0,
      reports: 0,
      evaluations: 0,
    };

    for (const s of semesters) {
      const updated = await prisma.semester.updateMany({
        where: { name: s.name },
        data: {
          startDate: s.startDate,
          endDate: s.endDate,
          status: s.status,
        },
      });
      counts.semesters += updated.count;
    }

    for (const c of companiesData) {
      const updated = await prisma.companyProfile.updateMany({
        where: { user: { email: c.email } },
        data: {
          reviewedAt: shiftOptionalSeedDate(c.reviewedAt, deltaDays),
          submittedAt: shiftOptionalSeedDate(c.submittedAt, deltaDays),
          reviewDueAt: shiftOptionalSeedDate(c.reviewDueAt, deltaDays),
          suspendedAt: shiftOptionalSeedDate(c.suspendedAt, deltaDays),
        },
      });
      counts.companies += updated.count;
    }

    for (const it of internshipsData) {
      const updated = await prisma.internship.updateMany({
        where: { id: it.id },
        data: {
          deadline: shiftOptionalSeedDate(it.deadline, deltaDays),
          startDate: shiftOptionalSeedDate(it.startDate, deltaDays),
          endDate: shiftOptionalSeedDate(it.endDate, deltaDays),
          moderatedAt: shiftOptionalSeedDate(it.moderatedAt, deltaDays),
          status: it.status,
        },
      });
      counts.internships += updated.count;
    }

    for (const a of applicationsData) {
      const updated = await prisma.application.updateMany({
        where: { id: a.id },
        data: {
          status: a.status,
          appliedAt: shiftSeedDate(a.appliedAt, deltaDays),
          acceptedAt: shiftOptionalSeedDate(a.acceptedAt, deltaDays),
          rejectedAt: shiftOptionalSeedDate(a.rejectedAt, deltaDays),
          withdrawnAt: shiftOptionalSeedDate(a.withdrawnAt, deltaDays),
          offeredAt: shiftOptionalSeedDate(a.offeredAt, deltaDays),
          offerExpiresAt: shiftOptionalSeedDate(a.offerExpiresAt, deltaDays),
          respondedAt: shiftOptionalSeedDate(a.respondedAt, deltaDays),
        },
      });
      counts.applications += updated.count;

      if (a.interview) {
        const interviewUpdated = await prisma.applicationInterview.updateMany({
          where: { applicationId: a.id },
          data: {
            scheduledAt: shiftSeedDate(a.interview.scheduledAt, deltaDays),
          },
        });
        counts.interviews += interviewUpdated.count;
      }

      if (a.emailLogs?.length) {
        for (const el of a.emailLogs) {
          await prisma.emailLog.updateMany({
            where: {
              applicationId: a.id,
              type: el.type,
              to: el.to,
            },
            data: {
              sentAt: shiftOptionalSeedDate(el.sentAt, deltaDays) ?? now,
            },
          });
        }
      }

      if (a.aiScan) {
        await prisma.aiScanJob.updateMany({
          where: { applicationId: a.id, completedAt: { not: null } },
          data: { completedAt: now },
        });
      }
    }

    for (const pl of placementsData) {
      const placement = await prisma.internshipPlacement.findUnique({
        where: { applicationId: pl.applicationId },
        select: { id: true },
      });
      if (!placement) continue;

      await prisma.internshipPlacement.update({
        where: { id: placement.id },
        data: {
          status: pl.status,
          academicStatus: pl.academicStatus,
          startDate: shiftOptionalSeedDate(pl.startDate, deltaDays),
          endDate: shiftOptionalSeedDate(pl.endDate, deltaDays),
          academicClosedAt: shiftOptionalSeedDate(
            pl.academicClosedAt,
            deltaDays,
          ),
        },
      });
      counts.placements += 1;

      if (pl.supervision) {
        await prisma.supervision.updateMany({
          where: { placementId: placement.id },
          data: {
            status: pl.supervision.status,
            assignedAt: shiftSeedDate(pl.supervision.assignedAt, deltaDays),
            completedAt: shiftOptionalSeedDate(
              pl.supervision.completedAt,
              deltaDays,
            ),
          },
        });
      }

      for (const r of pl.reports) {
        const reportUpdated = await prisma.report.updateMany({
          where: { placementId: placement.id, week: r.week },
          data: {
            status: r.status,
            submittedAt: shiftSeedDate(
              r.submittedAt || new Date('2026-09-15T00:00:00Z'),
              deltaDays,
            ),
            reviewedAt: shiftOptionalSeedDate(r.reviewedAt, deltaDays),
          },
        });
        counts.reports += reportUpdated.count;
      }

      if (pl.companyEvaluation) {
        const evalUpdated = await prisma.evaluation.updateMany({
          where: { placementId: placement.id, type: EvaluationType.COMPANY },
          data: {
            submittedAt: shiftSeedDate(
              pl.companyEvaluation.submittedAt,
              deltaDays,
            ),
          },
        });
        counts.evaluations += evalUpdated.count;
      }

      if (pl.lecturerEvaluation) {
        const evalUpdated = await prisma.evaluation.updateMany({
          where: { placementId: placement.id, type: EvaluationType.LECTURER },
          data: {
            submittedAt: shiftSeedDate(
              pl.lecturerEvaluation.submittedAt,
              deltaDays,
            ),
          },
        });
        counts.evaluations += evalUpdated.count;
      }
    }

    for (const sr of supportRequestsData) {
      if (!sr.repliedAt) continue;
      await prisma.supportRequest.updateMany({
        where: {
          title: sr.title,
          student: { user: { email: sr.studentEmail } },
        },
        data: {
          repliedAt: shiftSeedDate(sr.repliedAt, deltaDays),
        },
      });
    }

    await prisma.internshipReport.updateMany({
      where: { internshipId: 'seed-internship-rejected-scam' },
      data: {
        reviewedAt: shiftSeedDate(new Date('2026-11-03T11:00:00Z'), deltaDays),
      },
    });

    await prisma.internshipView.updateMany({
      where: {
        internship: {
          id: { startsWith: 'seed-internship-recruiting-' },
        },
      },
      data: {
        firstViewedAt: shiftSeedDate(
          new Date('2026-11-01T08:00:00Z'),
          deltaDays,
        ),
        lastViewedAt: now,
      },
    });

    await prisma.verificationToken.updateMany({
      where: { token: 'demo-unverified-token-careerbridge-2026' },
      data: { expiresAt: new Date(now.getTime() + DAY_MS) },
    });

    console.log('✅ Refreshed seed timestamps & demo statuses:', counts);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('❌ Failed to refresh seed dates:', err);
  process.exit(1);
});
