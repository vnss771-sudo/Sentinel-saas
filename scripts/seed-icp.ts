import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

async function main() {
  console.log('Seeding default ICP...');

  const icp = await db.iCP.upsert({
    where: { id: 'default-icp' },
    create: {
      id: 'default-icp',
      name: 'ANZ Trades & Construction (Default)',
      industries: [
        'Construction',
        'Civil',
        'Landscaping',
        'Trades',
        'Maintenance',
        'Facilities Management',
        'Plumbing',
        'Electrical',
        'HVAC',
        'Cleaning Services',
      ],
      locations: ['Australia', 'New Zealand'],
      roles: ['Owner', 'Director', 'Operations Manager', 'Site Manager', 'General Manager', 'Business Owner'],
      employeeMin: 5,
      employeeMax: 250,
      keywords: [
        'field service',
        'job management',
        'scheduling',
        'workforce management',
        'contractors',
        'subcontractors',
        'technicians',
        'service teams',
      ],
      technologies: [],
      hiringSignals: true,
      growthSignals: true,
      isActive: true,
    },
    update: {
      name: 'ANZ Trades & Construction (Default)',
      isActive: true,
    },
  });

  console.log('ICP created:', icp.name);

  // Create default active campaign
  const campaign = await db.campaign.upsert({
    where: { id: 'default-campaign' },
    create: {
      id: 'default-campaign',
      name: 'Daily Outreach Campaign',
      status: 'ACTIVE',
      channel: 'email',
      sequence: [
        { step: 1, dayOffset: 0, channel: 'email' },
        { step: 2, dayOffset: 3, channel: 'email' },
        { step: 3, dayOffset: 7, channel: 'email' },
        { step: 4, dayOffset: 14, channel: 'email' },
      ],
    },
    update: {},
  });

  console.log('Campaign created:', campaign.name);
  console.log('\nSeed complete! Next steps:');
  console.log('1. Configure API keys in .env');
  console.log('2. Run: npm run db:push (or prisma migrate deploy)');
  console.log('3. Visit /dashboard to manage leads');
  console.log('4. POST /api/scheduler to trigger the pipeline');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => db.$disconnect());
