import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Clean existing data
  await prisma.notification.deleteMany();
  await prisma.activity.deleteMany();
  await prisma.note.deleteMany();
  await prisma.task.deleteMany();
  await prisma.quotation.deleteMany();
  await prisma.assignment.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash('password123', 10);

  // Create Users
  const admin = await prisma.user.create({
    data: {
      email: 'admin@crm.com',
      password: passwordHash,
      firstName: 'Admin',
      lastName: 'Super',
      phone: '+971501234567',
      role: 'SUPER_ADMIN',
    },
  });

  const sales1 = await prisma.user.create({
    data: {
      email: 'ahmed@crm.com',
      password: passwordHash,
      firstName: 'Ahmed',
      lastName: 'Hassan',
      phone: '+971502345678',
      role: 'SALESPERSON',
    },
  });

  const sales2 = await prisma.user.create({
    data: {
      email: 'sara@crm.com',
      password: passwordHash,
      firstName: 'Sara',
      lastName: 'Ali',
      phone: '+971503456789',
      role: 'SALESPERSON',
    },
  });

  const sales3 = await prisma.user.create({
    data: {
      email: 'omar@crm.com',
      password: passwordHash,
      firstName: 'Omar',
      lastName: 'Khan',
      phone: '+971504567890',
      role: 'SALESPERSON',
    },
  });

  console.log('✅ Users created');

  // Create Leads
  const leadsData = [
    { customerName: 'Mohammed Al Rashid', phone: '+971551111111', email: 'mohammed@example.com', projectType: 'Villa Renovation', location: 'Dubai Marina', budget: 250000, source: 'WEBSITE', status: 'NEW', assignedToId: null },
    { customerName: 'Fatima Bin Zayed', phone: '+971552222222', email: 'fatima@example.com', projectType: 'Office Interior', location: 'Business Bay', budget: 180000, source: 'REFERRAL', status: 'CONTACTED', assignedToId: sales1.id },
    { customerName: 'Ali Al Maktoum', phone: '+971553333333', email: 'ali@example.com', projectType: 'Apartment Design', location: 'JBR', budget: 95000, source: 'INSTAGRAM', status: 'FOLLOW_UP', assignedToId: sales1.id },
    { customerName: 'Layla Hassan', phone: '+971554444444', email: 'layla@example.com', projectType: 'Restaurant Fit-out', location: 'DIFC', budget: 320000, source: 'GOOGLE_ADS', status: 'QUOTATION_SENT', assignedToId: sales2.id },
    { customerName: 'Youssef Mansour', phone: '+971555555555', email: 'youssef@example.com', projectType: 'Retail Store', location: 'Mall of Emirates', budget: 150000, source: 'FACEBOOK_ADS', status: 'NEGOTIATION', assignedToId: sales2.id },
    { customerName: 'Aisha Khalid', phone: '+971556666666', email: 'aisha@example.com', projectType: 'Villa Interior', location: 'Palm Jumeirah', budget: 500000, source: 'REFERRAL', status: 'CONVERTED', assignedToId: sales1.id },
    { customerName: 'Khalid Omar', phone: '+971557777777', email: 'khalid@example.com', projectType: 'Penthouse Design', location: 'Downtown Dubai', budget: 400000, source: 'WEBSITE', status: 'LOST', lostReason: 'price_too_high', assignedToId: sales3.id },
    { customerName: 'Noor Ahmed', phone: '+971558888888', email: 'noor@example.com', projectType: 'School Renovation', location: 'Al Barsha', budget: 200000, source: 'PHONE', status: 'LOST', lostReason: 'competitor', assignedToId: sales2.id },
    { customerName: 'Ibrahim Saeed', phone: '+971559999999', email: 'ibrahim@example.com', projectType: 'Warehouse Office', location: 'Jebel Ali', budget: 75000, source: 'WALK_IN', status: 'NEW', assignedToId: null },
    { customerName: 'Mariam Al Suwaidi', phone: '+971550000001', email: 'mariam@example.com', projectType: 'Spa Design', location: 'Jumeirah', budget: 280000, source: 'INSTAGRAM', status: 'CONTACTED', assignedToId: sales3.id },
    { customerName: 'Hassan Tariq', phone: '+971550000002', email: 'hassan.t@example.com', projectType: 'Clinic Interior', location: 'Healthcare City', budget: 190000, source: 'GOOGLE_ADS', status: 'LOST', lostReason: 'price_too_high', assignedToId: sales1.id },
    { customerName: 'Dana Farouk', phone: '+971550000003', email: 'dana@example.com', projectType: 'Home Office', location: 'Arabian Ranches', budget: 45000, source: 'WEBSITE', status: 'LOST', lostReason: 'no_response', assignedToId: sales2.id },
    { customerName: 'Rami Al Fahim', phone: '+971550000004', email: 'rami@example.com', projectType: 'Gym Fit-out', location: 'Sports City', budget: 120000, source: 'REFERRAL', status: 'FOLLOW_UP', assignedToId: sales3.id },
    { customerName: 'Salma Nasser', phone: '+971550000005', email: 'salma@example.com', projectType: 'Boutique Hotel', location: 'Al Quoz', budget: 650000, source: 'WEBSITE', status: 'NEGOTIATION', assignedToId: sales1.id },
    { customerName: 'Tariq Al Dhaheri', phone: '+971550000006', email: 'tariq@example.com', projectType: 'Showroom Design', location: 'Sheikh Zayed Rd', budget: 340000, source: 'WALK_IN', status: 'LOST', lostReason: 'not_interested', assignedToId: sales3.id },
  ];

  const leads = [];
  for (const data of leadsData) {
    const lead = await prisma.lead.create({
      data: {
        ...data,
        createdById: admin.id,
        inquiryDate: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
      },
    });
    leads.push(lead);
  }

  console.log('✅ Leads created');

  // Create Assignments for assigned leads
  for (const lead of leads) {
    if (lead.assignedToId) {
      await prisma.assignment.create({
        data: {
          leadId: lead.id,
          assignedToId: lead.assignedToId,
          assignedById: admin.id,
          status: lead.status === 'NEW' ? 'pending' : 'accepted',
        },
      });
    }
  }

  console.log('✅ Assignments created');

  // Create Activities (timeline entries)
  for (const lead of leads) {
    await prisma.activity.create({
      data: {
        type: 'CREATED',
        title: 'Lead created',
        description: `Lead ${lead.customerName} was created`,
        leadId: lead.id,
        userId: admin.id,
      },
    });

    if (lead.assignedToId) {
      await prisma.activity.create({
        data: {
          type: 'ASSIGNMENT',
          title: 'Lead assigned',
          description: `Lead was assigned to a salesperson`,
          leadId: lead.id,
          userId: admin.id,
        },
      });
    }

    if (lead.status !== 'NEW') {
      await prisma.activity.create({
        data: {
          type: 'STATUS_CHANGE',
          title: 'Status changed',
          description: `Status changed to ${lead.status}`,
          leadId: lead.id,
          userId: lead.assignedToId || admin.id,
        },
      });
    }
  }

  console.log('✅ Activities created');

  // Create some tasks
  const taskLeads = leads.filter(l => l.assignedToId && l.status !== 'LOST');
  for (const lead of taskLeads.slice(0, 5)) {
    await prisma.task.create({
      data: {
        title: `Follow up with ${lead.customerName}`,
        description: 'Schedule a call to discuss project requirements',
        leadId: lead.id,
        assignedToId: lead.assignedToId!,
        dueDate: new Date(Date.now() + Math.random() * 7 * 24 * 60 * 60 * 1000),
        status: Math.random() > 0.5 ? 'completed' : 'pending',
      },
    });
  }

  console.log('✅ Tasks created');

  // Create some notes
  for (const lead of leads.slice(0, 8)) {
    await prisma.note.create({
      data: {
        content: `Initial contact made with ${lead.customerName}. Discussed project scope and timeline.`,
        leadId: lead.id,
        createdById: lead.assignedToId || admin.id,
      },
    });

    await prisma.activity.create({
      data: {
        type: 'NOTE',
        title: 'Note added',
        description: 'A note was added to this lead',
        leadId: lead.id,
        userId: lead.assignedToId || admin.id,
      },
    });
  }

  console.log('✅ Notes created');

  // Create some notifications
  for (const lead of leads.filter(l => l.assignedToId)) {
    await prisma.notification.create({
      data: {
        title: 'New Lead Assignment',
        message: `You have been assigned the lead: ${lead.customerName}`,
        type: 'ASSIGNMENT',
        userId: lead.assignedToId!,
        leadId: lead.id,
        readStatus: Math.random() > 0.3,
      },
    });
  }

  console.log('✅ Notifications created');
  console.log('🎉 Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
