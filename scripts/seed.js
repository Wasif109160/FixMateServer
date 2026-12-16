require('dotenv').config();
const { MongoClient } = require('mongodb');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/fixmate';
const DB_NAME = process.env.DB_NAME || 'fixmate';

const SERVICES = [
  // Smartphone (2)
  {
    title: 'iPhone & Android OLED Screen Replacement',
    category: 'Smartphone',
    description:
      'OEM-grade OLED/LCD display replacement with True Tone calibration and 90-day part warranty.',
    image:
      'https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?auto=format&fit=crop&w=900&q=80',
    basePrice: 89,
    estimatedDuration: '45 mins',
    serviceMode: 'Shop Drop-off',
    serviceArea: 'Downtown Austin',
    technicianName: 'Marcus Rivera',
    technicianEmail: 'tech1@fixmate.io',
    approvalStatus: 'approved',
    isAvailable: true,
  },
  {
    title: 'Smartphone Battery & Charging Port Repair',
    category: 'Smartphone',
    description:
      'Fix fast-draining batteries or loose USB-C/Lightning charging ports with genuine replacement cells.',
    image:
      'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=80',
    basePrice: 55,
    estimatedDuration: '40 mins',
    serviceMode: 'Home Visit',
    serviceArea: 'South Austin',
    technicianName: 'Marcus Rivera',
    technicianEmail: 'tech1@fixmate.io',
    approvalStatus: 'approved',
    isAvailable: true,
  },
  // Laptop & PC (2)
  {
    title: 'MacBook & Laptop Thermal Repasting + Fan Clean',
    category: 'Laptop & PC',
    description:
      'Solve overheating and loud fan noise with ultrasonic dust removal and high-conductivity thermal paste.',
    image:
      'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80',
    basePrice: 65,
    estimatedDuration: '1.5 hours',
    serviceMode: 'Shop Drop-off',
    serviceArea: 'Downtown Austin',
    technicianName: 'Marcus Rivera',
    technicianEmail: 'tech1@fixmate.io',
    approvalStatus: 'approved',
    isAvailable: true,
  },
  {
    title: 'Laptop SSD Upgrade & OS Data Migration',
    category: 'Laptop & PC',
    description:
      'Boost slow laptops with NVMe SSD cloning, OS optimization, and full driver verification.',
    image:
      'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=900&q=80',
    basePrice: 75,
    estimatedDuration: '2 hours',
    serviceMode: 'Home Visit',
    serviceArea: 'South Congress',
    technicianName: 'Marcus Rivera',
    technicianEmail: 'tech1@fixmate.io',
    approvalStatus: 'approved',
    isAvailable: true,
  },
  // AC (2)
  {
    title: 'Split AC Deep Jet Cleaning & Gas Top-Up',
    category: 'AC',
    description:
      'Complete indoor/outdoor coil pressure wash, drain line unclogging, and R32/R410A pressure check.',
    image:
      'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=900&q=80',
    basePrice: 79,
    estimatedDuration: '1.5 hours',
    serviceMode: 'Home Visit',
    serviceArea: 'North Austin',
    technicianName: 'Daniel Okafor',
    technicianEmail: 'tech2@fixmate.io',
    approvalStatus: 'approved',
    isAvailable: true,
  },
  {
    title: 'Central AC Compressor & Thermostat Diagnostics',
    category: 'AC',
    description:
      'Full electrical and refrigerant diagnostics for weak cooling, capacitor failure, or smart thermostat faults.',
    image:
      'https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=900&q=80',
    basePrice: 95,
    estimatedDuration: '2 hours',
    serviceMode: 'Home Visit',
    serviceArea: 'Round Rock',
    technicianName: 'Daniel Okafor',
    technicianEmail: 'tech2@fixmate.io',
    approvalStatus: 'approved',
    isAvailable: true,
  },
  // Refrigerator (2)
  {
    title: 'Refrigerator Cooling & Compressor Relay Fix',
    category: 'Refrigerator',
    description:
      'Restore proper freezer and fridge temperatures by servicing defrost heaters, fans, and start relays.',
    image:
      'https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?auto=format&fit=crop&w=900&q=80',
    basePrice: 85,
    estimatedDuration: '1.5 hours',
    serviceMode: 'Home Visit',
    serviceArea: 'North Austin',
    technicianName: 'Daniel Okafor',
    technicianEmail: 'tech2@fixmate.io',
    approvalStatus: 'approved',
    isAvailable: true,
  },
  {
    title: 'Fridge Door Gasket & Ice Maker Repair',
    category: 'Refrigerator',
    description:
      'Replace worn magnetic door seals and fix leaking or jammed automatic ice dispensers.',
    image:
      'https://images.unsplash.com/photo-1571175443880-49e1d25b2bc5?auto=format&fit=crop&w=900&q=80',
    basePrice: 60,
    estimatedDuration: '1 hour',
    serviceMode: 'Home Visit',
    serviceArea: 'Downtown Austin',
    technicianName: 'Daniel Okafor',
    technicianEmail: 'tech2@fixmate.io',
    approvalStatus: 'approved',
    isAvailable: true,
  },
  // TV (2)
  {
    title: '4K LED/OLED TV Backlight & Power Board Repair',
    category: 'TV',
    description:
      'Fix dim screens, sound-with-no-picture, or power-cycling issues on Samsung, LG, and Sony TVs.',
    image:
      'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?auto=format&fit=crop&w=900&q=80',
    basePrice: 110,
    estimatedDuration: '2 hours',
    serviceMode: 'Shop Drop-off',
    serviceArea: 'South Austin',
    technicianName: 'Marcus Rivera',
    technicianEmail: 'tech1@fixmate.io',
    approvalStatus: 'approved',
    isAvailable: true,
  },
  {
    title: 'Smart TV HDMI Port & Wall-Mount Diagnostics',
    category: 'TV',
    description:
      'Repair broken HDMI ports, Wi-Fi module drops, and audio sync issues.',
    image:
      'https://images.unsplash.com/photo-1461151304267-38535e780c79?auto=format&fit=crop&w=900&q=80',
    basePrice: 70,
    estimatedDuration: '1 hour',
    serviceMode: 'Home Visit',
    serviceArea: 'Downtown Austin',
    technicianName: 'Marcus Rivera',
    technicianEmail: 'tech1@fixmate.io',
    approvalStatus: 'approved',
    isAvailable: true,
  },
  // Washing Machine (2)
  {
    title: 'Front-Load Washer Drain Pump & Drum Bearing Fix',
    category: 'Washing Machine',
    description:
      'Eliminate loud spin-cycle vibration, drainage errors, and door-lock faults.',
    image:
      'https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?auto=format&fit=crop&w=900&q=80',
    basePrice: 90,
    estimatedDuration: '2 hours',
    serviceMode: 'Home Visit',
    serviceArea: 'North Austin',
    technicianName: 'Daniel Okafor',
    technicianEmail: 'tech2@fixmate.io',
    approvalStatus: 'approved',
    isAvailable: true,
  },
  {
    title: 'Washer Inlet Valve & Control PCB Servicing',
    category: 'Washing Machine',
    description:
      'Fix water fill failures, error codes, and unresponsive front-panel controls.',
    image:
      'https://images.unsplash.com/photo-1545173168-9f1947eebb7f?auto=format&fit=crop&w=900&q=80',
    basePrice: 72,
    estimatedDuration: '1.5 hours',
    serviceMode: 'Home Visit',
    serviceArea: 'Round Rock',
    technicianName: 'Daniel Okafor',
    technicianEmail: 'tech2@fixmate.io',
    approvalStatus: 'approved',
    isAvailable: true,
  },
  // Electrical (2)
  {
    title: 'Home Circuit Breaker & GFCI Outlet Upgrade',
    category: 'Electrical',
    description:
      'Troubleshoot tripping breakers, install GFCI safety outlets, and test grounding.',
    image:
      'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=900&q=80',
    basePrice: 68,
    estimatedDuration: '1 hour',
    serviceMode: 'Home Visit',
    serviceArea: 'North Austin',
    technicianName: 'Daniel Okafor',
    technicianEmail: 'tech2@fixmate.io',
    approvalStatus: 'approved',
    isAvailable: true,
  },
  {
    title: 'Smart Ceiling Fan & Dimmer Switch Installation',
    category: 'Electrical',
    description:
      'Safe installation and wiring of smart switches, ceiling fans, and surge protectors.',
    image:
      'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=900&q=80',
    basePrice: 59,
    estimatedDuration: '1 hour',
    serviceMode: 'Home Visit',
    serviceArea: 'Downtown Austin',
    technicianName: 'Daniel Okafor',
    technicianEmail: 'tech2@fixmate.io',
    approvalStatus: 'approved',
    isAvailable: true,
  },
  // Pending & Rejected examples
  {
    title: 'Gaming Console HDMI Retimer IC Replacement',
    category: 'TV',
    description:
      'Micro-soldering HDMI 2.1 port and retimer chip replacement for PS5 and Xbox Series X.',
    image:
      'https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?auto=format&fit=crop&w=900&q=80',
    basePrice: 120,
    estimatedDuration: '2 hours',
    serviceMode: 'Shop Drop-off',
    serviceArea: 'Downtown Austin',
    technicianName: 'Marcus Rivera',
    technicianEmail: 'tech1@fixmate.io',
    approvalStatus: 'pending',
    isAvailable: true,
  },
  {
    title: 'Commercial Walk-In Freezer Overhaul',
    category: 'Refrigerator',
    description:
      'Full compressor and evaporator rebuild for commercial cold-storage units.',
    image:
      'https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?auto=format&fit=crop&w=900&q=80',
    basePrice: 320,
    estimatedDuration: '4 hours',
    serviceMode: 'Home Visit',
    serviceArea: 'Austin Metro',
    technicianName: 'Daniel Okafor',
    technicianEmail: 'tech2@fixmate.io',
    approvalStatus: 'rejected',
    isAvailable: true,
  },
];

async function main() {
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  const db = client.db(DB_NAME);

  await db.collection('services').deleteMany({});
  await db.collection('bookings').deleteMany({});
  await db.collection('payments').deleteMany({});

  const now = new Date();
  const serviceDocs = SERVICES.map((s, idx) => ({
    ...s,
    createdAt: new Date(now.getTime() - idx * 3600 * 1000),
  }));

  const insertResult = await db.collection('services').insertMany(serviceDocs);
  const insertedIds = Object.values(insertResult.insertedIds);

  const s0 = serviceDocs[0];
  const s2 = serviceDocs[2];
  const s4 = serviceDocs[4];
  const s6 = serviceDocs[6];
  const s8 = serviceDocs[8];
  const s10 = serviceDocs[10];
  const s12 = serviceDocs[12];

  const futureDate = new Date(now.getTime() + 3 * 24 * 3600 * 1000);

  const bookings = [
    {
      serviceId: insertedIds[0].toString(),
      serviceTitle: s0.title,
      serviceImage: s0.image,
      category: s0.category,
      basePrice: s0.basePrice,
      technicianName: s0.technicianName,
      technicianEmail: s0.technicianEmail,
      customerName: 'Sophia Lin',
      customerEmail: 'customer1@fixmate.io',
      customerPhone: '+1 555 300 0101',
      address: '101 Congress Ave, Austin, TX',
      preferredDate: futureDate,
      problemDescription: 'Screen cracked near top speaker and touch is unresponsive.',
      status: 'requested',
      finalAmount: s0.basePrice,
      paymentStatus: 'unpaid',
      statusHistory: [{ status: 'requested', changedAt: now }],
      createdAt: new Date(now.getTime() - 1 * 3600 * 1000),
    },
    {
      serviceId: insertedIds[4].toString(),
      serviceTitle: s4.title,
      serviceImage: s4.image,
      category: s4.category,
      basePrice: s4.basePrice,
      technicianName: s4.technicianName,
      technicianEmail: s4.technicianEmail,
      customerName: 'Liam Carter',
      customerEmail: 'customer2@fixmate.io',
      customerPhone: '+1 555 300 0102',
      address: '4502 Burnet Rd, Austin, TX',
      preferredDate: futureDate,
      problemDescription: 'AC blowing warm air and indoor unit is dripping water.',
      status: 'accepted',
      finalAmount: s4.basePrice,
      paymentStatus: 'unpaid',
      statusHistory: [
        { status: 'requested', changedAt: new Date(now.getTime() - 5 * 3600 * 1000) },
        { status: 'accepted', changedAt: new Date(now.getTime() - 3 * 3600 * 1000) },
      ],
      createdAt: new Date(now.getTime() - 5 * 3600 * 1000),
    },
    {
      serviceId: insertedIds[6].toString(),
      serviceTitle: s6.title,
      serviceImage: s6.image,
      category: s6.category,
      basePrice: s6.basePrice,
      technicianName: s6.technicianName,
      technicianEmail: s6.technicianEmail,
      customerName: 'Maya Patel',
      customerEmail: 'customer3@fixmate.io',
      customerPhone: '+1 555 300 0103',
      address: '2200 S Congress Ave, Austin, TX',
      preferredDate: futureDate,
      problemDescription: 'Refrigerator compressor clicks every 3 minutes and is not cooling.',
      status: 'in-progress',
      finalAmount: s6.basePrice,
      paymentStatus: 'unpaid',
      statusHistory: [
        { status: 'requested', changedAt: new Date(now.getTime() - 8 * 3600 * 1000) },
        { status: 'accepted', changedAt: new Date(now.getTime() - 6 * 3600 * 1000) },
        { status: 'in-progress', changedAt: new Date(now.getTime() - 2 * 3600 * 1000) },
      ],
      createdAt: new Date(now.getTime() - 8 * 3600 * 1000),
    },
    {
      serviceId: insertedIds[2].toString(),
      serviceTitle: s2.title,
      serviceImage: s2.image,
      category: s2.category,
      basePrice: s2.basePrice,
      technicianName: s2.technicianName,
      technicianEmail: s2.technicianEmail,
      customerName: 'Sophia Lin',
      customerEmail: 'customer1@fixmate.io',
      customerPhone: '+1 555 300 0101',
      address: '101 Congress Ave, Austin, TX',
      preferredDate: futureDate,
      problemDescription: 'MacBook Pro thermal throttling during video calls and loud fan.',
      status: 'completed',
      finalAmount: 75,
      paymentStatus: 'unpaid',
      statusHistory: [
        { status: 'requested', changedAt: new Date(now.getTime() - 24 * 3600 * 1000) },
        { status: 'accepted', changedAt: new Date(now.getTime() - 20 * 3600 * 1000) },
        { status: 'in-progress', changedAt: new Date(now.getTime() - 16 * 3600 * 1000) },
        { status: 'completed', changedAt: new Date(now.getTime() - 12 * 3600 * 1000) },
      ],
      createdAt: new Date(now.getTime() - 24 * 3600 * 1000),
    },
    {
      serviceId: insertedIds[10].toString(),
      serviceTitle: s10.title,
      serviceImage: s10.image,
      category: s10.category,
      basePrice: s10.basePrice,
      technicianName: s10.technicianName,
      technicianEmail: s10.technicianEmail,
      customerName: 'Sophia Lin',
      customerEmail: 'customer1@fixmate.io',
      customerPhone: '+1 555 300 0101',
      address: '101 Congress Ave, Austin, TX',
      preferredDate: futureDate,
      problemDescription: 'Washer stops mid-cycle with OE drain error and standing water.',
      status: 'completed',
      finalAmount: 95,
      paymentStatus: 'paid',
      statusHistory: [
        { status: 'requested', changedAt: new Date(now.getTime() - 72 * 3600 * 1000) },
        { status: 'accepted', changedAt: new Date(now.getTime() - 68 * 3600 * 1000) },
        { status: 'in-progress', changedAt: new Date(now.getTime() - 60 * 3600 * 1000) },
        { status: 'completed', changedAt: new Date(now.getTime() - 50 * 3600 * 1000) },
      ],
      createdAt: new Date(now.getTime() - 72 * 3600 * 1000),
    },
    {
      serviceId: insertedIds[8].toString(),
      serviceTitle: s8.title,
      serviceImage: s8.image,
      category: s8.category,
      basePrice: s8.basePrice,
      technicianName: s8.technicianName,
      technicianEmail: s8.technicianEmail,
      customerName: 'Liam Carter',
      customerEmail: 'customer2@fixmate.io',
      customerPhone: '+1 555 300 0102',
      address: '4502 Burnet Rd, Austin, TX',
      preferredDate: futureDate,
      problemDescription: 'TV screen has vertical lines after accidental impact on corner.',
      status: 'rejected',
      finalAmount: s8.basePrice,
      paymentStatus: 'unpaid',
      statusHistory: [
        { status: 'requested', changedAt: new Date(now.getTime() - 48 * 3600 * 1000) },
        { status: 'rejected', changedAt: new Date(now.getTime() - 46 * 3600 * 1000) },
      ],
      createdAt: new Date(now.getTime() - 48 * 3600 * 1000),
    },
    {
      serviceId: insertedIds[12].toString(),
      serviceTitle: s12.title,
      serviceImage: s12.image,
      category: s12.category,
      basePrice: s12.basePrice,
      technicianName: s12.technicianName,
      technicianEmail: s12.technicianEmail,
      customerName: 'Maya Patel',
      customerEmail: 'customer3@fixmate.io',
      customerPhone: '+1 555 300 0103',
      address: '2200 S Congress Ave, Austin, TX',
      preferredDate: futureDate,
      problemDescription: 'Kitchen GFCI outlet keeps tripping whenever microwave runs.',
      status: 'cancelled',
      finalAmount: s12.basePrice,
      paymentStatus: 'unpaid',
      statusHistory: [
        { status: 'requested', changedAt: new Date(now.getTime() - 30 * 3600 * 1000) },
        { status: 'cancelled', changedAt: new Date(now.getTime() - 28 * 3600 * 1000) },
      ],
      createdAt: new Date(now.getTime() - 30 * 3600 * 1000),
    },
  ];

  const bookingInsert = await db.collection('bookings').insertMany(bookings);
  const bookingIds = Object.values(bookingInsert.insertedIds);

  // Matching payment for the paid booking (index 4)
  await db.collection('payments').insertOne({
    bookingId: bookingIds[4].toString(),
    serviceTitle: s10.title,
    customerName: 'Sophia Lin',
    customerEmail: 'customer1@fixmate.io',
    technicianName: s10.technicianName,
    technicianEmail: s10.technicianEmail,
    amount: 95,
    currency: 'usd',
    transactionId: 'pi_seed_3QxFixMateDemo001',
    stripeSessionId: 'cs_test_seed_FixMateDemoSession001',
    paymentStatus: 'paid',
    paidAt: new Date(now.getTime() - 48 * 3600 * 1000),
  });

  console.log(`Seeded ${serviceDocs.length} services, ${bookings.length} bookings, and 1 payment.`);
  console.log('\nTest Credentials (run client/scripts/seed-users.ts first):');
  console.log('  Admin:      admin@fixmate.io / Admin123!');
  console.log('  Technician: tech1@fixmate.io / Tech123!');
  console.log('  Technician: tech2@fixmate.io / Tech123!');
  console.log('  Customer:   customer1@fixmate.io / Customer123!');
  console.log('  Customer:   customer2@fixmate.io / Customer123!');
  console.log('  Customer:   customer3@fixmate.io / Customer123!');

  await client.close();
}

main().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
