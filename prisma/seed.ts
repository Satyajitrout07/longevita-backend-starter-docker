import { Prisma, PrismaClient } from '@prisma/client';
import { HEALTH_CATEGORIES, HEALTH_TESTS } from '../src/health-tests/health-tests.data';

const prisma = new PrismaClient();

function testFields(test: (typeof HEALTH_TESTS)[number]) {
  return {
    categoryId: test.categoryId,
    groupName: test.group,
    name: test.name,
    popular: test.popular,
    sampleType: test.sampleType,
    placeholderPrice: test.placeholderPrice,
    shortDescription: test.shortDescription,
    biomarkers: test.biomarkers as Prisma.InputJsonValue,
    preparation: test.preparation,
  };
}

async function main() {
  for (const [index, category] of HEALTH_CATEGORIES.entries()) {
    await prisma.healthTestCategory.upsert({
      where: { id: category.id },
      update: { name: category.name, tagline: category.tagline, sortOrder: index },
      create: {
        id: category.id,
        name: category.name,
        tagline: category.tagline,
        sortOrder: index,
      },
    });
  }

  for (const test of HEALTH_TESTS) {
    const data = testFields(test);
    await prisma.healthTest.upsert({
      where: { id: test.id },
      update: data,
      create: { id: test.id, ...data },
    });
  }

  console.log(
    `Seeded ${HEALTH_CATEGORIES.length} categories and ${HEALTH_TESTS.length} tests`,
  );
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
