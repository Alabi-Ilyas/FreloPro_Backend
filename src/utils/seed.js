/**
 * FreloPro seed script
 * Usage: npm run seed
 * Seeds one freelancer, three clients, four projects with tasks,
 * four invoices, three appointments and availability config.
 */

import "dotenv/config";
import mongoose      from "mongoose";
import bcrypt        from "bcryptjs";
import { connectDB } from "./db.js";

import User         from "../models/User.model.js";
import ClientProfile from "../models/ClientProfile.model.js";
import Project      from "../models/Project.model.js";
import Invoice      from "../models/Invoice.model.js";
import Appointment  from "../models/Appointment.model.js";
import Availability from "../models/Availability.model.js";

async function seed() {
  await connectDB();
  console.log("\n🌱  Starting seed...\n");

  // ── Wipe existing data ──────────────────────────────────────────────────────
  await Promise.all([
    User.deleteMany({}),
    ClientProfile.deleteMany({}),
    Project.deleteMany({}),
    Invoice.deleteMany({}),
    Appointment.deleteMany({}),
    Availability.deleteMany({}),
  ]);
  console.log("🗑   Cleared existing data");

  // ── Freelancer ──────────────────────────────────────────────────────────────
  const freelancer = await User.create({
    name:         "Alex Jordan",
    email:        "alex@freelance.io",
    password:     "password123",
    role:         "freelancer",
    businessName: "AJ Creative Studio",
    theme:        "dark",
    isVerified:   true,
  });
  console.log(`👤  Freelancer: ${freelancer.email} / password123`);

  // ── Availability ────────────────────────────────────────────────────────────
  await Availability.create({
    freelancerId: freelancer._id,
    slots: [
      { day: "Mon", on: true,  start: "09:00", end: "17:00" },
      { day: "Tue", on: true,  start: "09:00", end: "17:00" },
      { day: "Wed", on: true,  start: "09:00", end: "17:00" },
      { day: "Thu", on: true,  start: "10:00", end: "16:00" },
      { day: "Fri", on: true,  start: "09:00", end: "14:00" },
      { day: "Sat", on: false, start: "10:00", end: "13:00" },
      { day: "Sun", on: false, start: "10:00", end: "13:00" },
    ],
    slotDuration:   30,
    bufferBetween:  0,
    timezone:       "Europe/London",
    maxAdvanceDays: 60,
    minNoticeHours: 2,
  });
  console.log("📅  Availability created");

  // ── Client portal users ──────────────────────────────────────────────────────
  const clientUsers = await User.insertMany([
    { name: "Priya Sharma", email: "priya@techcorp.com",  password: "password123", role: "client", freelancerId: freelancer._id, isVerified: true },
    { name: "Marcus Webb",  email: "marcus@webbauto.com", password: "password123", role: "client", freelancerId: freelancer._id, isVerified: true },
    { name: "Liu Chen",     email: "liu@startupx.io",     password: "password123", role: "client", freelancerId: freelancer._id, isVerified: true },
  ]);
  console.log("👥  Client portal users created");

  // ── Client profiles ─────────────────────────────────────────────────────────
  const [priya, marcus, liu] = await ClientProfile.insertMany([
    {
      freelancerId: freelancer._id, userId: clientUsers[0]._id,
      name: "Priya Sharma",  email: "priya@techcorp.com",  phone: "+44 7700 900123",
      notes: "Prefers Slack. Invoices net-30.", color: "#7C6EF8", hasPortalAccess: true, portalInviteSent: true,
    },
    {
      freelancerId: freelancer._id, userId: clientUsers[1]._id,
      name: "Marcus Webb",   email: "marcus@webbauto.com", phone: "+44 7700 900456",
      notes: "Follow brand guidelines strictly.", color: "#3ECFA4", hasPortalAccess: true, portalInviteSent: true,
    },
    {
      freelancerId: freelancer._id, userId: clientUsers[2]._id,
      name: "Liu Chen",      email: "liu@startupx.io",     phone: "+44 7700 900789",
      notes: "Fast turnaround required.", color: "#F0C840", hasPortalAccess: true, portalInviteSent: true,
    },
  ]);
  console.log("🗂   Client profiles created");

  // ── Projects ────────────────────────────────────────────────────────────────
  const now = new Date();
  const dt  = (days) => new Date(now.getTime() + days * 86400000);

  const [proj1, proj2, proj3, proj4] = await Project.insertMany([
    {
      freelancerId: freelancer._id, clientId: priya._id,
      name: "TechCorp Rebrand", status: "In Progress",
      budget: 4800, deadline: dt(28),
      description: "Full brand refresh including logo, style guide, and web assets.",
      tasks: [
        { text: "Logo concepts (3 variants)",        status: "Done",        due: dt(-20), order: 0 },
        { text: "Color palette & typography guide",  status: "Done",        due: dt(-13), order: 1 },
        { text: "Brand style guide document",        status: "In Progress", due: dt(5),   order: 2 },
        { text: "Web asset kit (icons, banners)",    status: "Pending",     due: dt(15),  order: 3 },
        { text: "Final delivery & handoff",          status: "Pending",     due: dt(28),  order: 4 },
      ],
    },
    {
      freelancerId: freelancer._id, clientId: marcus._id,
      name: "Webb Auto Website", status: "Pending",
      budget: 3200, deadline: dt(45),
      description: "5-page website redesign for car dealership.",
      tasks: [
        { text: "Wireframes & sitemap",  status: "In Progress", due: dt(8),  order: 0 },
        { text: "Design mockups",        status: "Pending",     due: dt(19), order: 1 },
        { text: "Dev handoff package",   status: "Pending",     due: dt(34), order: 2 },
      ],
    },
    {
      freelancerId: freelancer._id, clientId: liu._id,
      name: "StartupX Pitch Deck", status: "Done",
      budget: 1500, deadline: dt(-2),
      description: "12-slide investor pitch deck design.",
      tasks: [
        { text: "Content outline", status: "Done", due: dt(-17), order: 0 },
        { text: "Slide design",    status: "Done", due: dt(-4),  order: 1 },
      ],
    },
    {
      freelancerId: freelancer._id, clientId: priya._id,
      name: "Q3 Social Media Pack", status: "Overdue",
      budget: 900, deadline: dt(-12),
      description: "30 social media templates for Instagram & LinkedIn.",
      tasks: [
        { text: "Instagram templates", status: "Overdue", due: dt(-17), order: 0 },
        { text: "LinkedIn templates",  status: "Pending", due: dt(-12), order: 1 },
      ],
    },
  ]);
  console.log("📁  Projects created");

  // ── Invoices ────────────────────────────────────────────────────────────────
  const invoiceData = [
    {
      freelancerId: freelancer._id, clientId: priya._id, projectId: proj1._id,
      invoiceNumber: "INV-001", status: "Unpaid",
      items: [{ desc: "Brand strategy & logo design", qty: 1, rate: 2400 }],
      tax: 0, issueDate: dt(-10), dueDate: dt(20),
    },
    {
      freelancerId: freelancer._id, clientId: liu._id, projectId: proj3._id,
      invoiceNumber: "INV-002", status: "Paid",
      items: [{ desc: "Pitch deck design (12 slides)", qty: 1, rate: 1500 }],
      tax: 0, issueDate: dt(-14), dueDate: dt(1),
      paidAt: dt(-2),
    },
    {
      freelancerId: freelancer._id, clientId: marcus._id, projectId: proj2._id,
      invoiceNumber: "INV-003", status: "Review",
      items: [{ desc: "Wireframing & UX design", qty: 1, rate: 1600 }],
      tax: 0, issueDate: dt(-5), dueDate: dt(25),
      reviewNote: "The rate was higher than agreed — please review.",
      reviewRequestedAt: dt(-2),
    },
    {
      freelancerId: freelancer._id, clientId: priya._id, projectId: proj4._id,
      invoiceNumber: "INV-004", status: "Unpaid",
      items: [{ desc: "Social media template pack", qty: 30, rate: 30 }],
      tax: 0, issueDate: dt(-8), dueDate: dt(22),
    },
  ];

  // Compute subtotals
  const invoices = await Invoice.insertMany(
    invoiceData.map(inv => ({
      ...inv,
      subtotal: inv.items.reduce((s, i) => s + i.qty * i.rate, 0),
      taxAmount: 0,
      amount: inv.items.reduce((s, i) => s + i.qty * i.rate, 0),
    }))
  );
  console.log("💸  Invoices created");

  // ── Appointments ────────────────────────────────────────────────────────────
  await Appointment.insertMany([
    {
      freelancerId: freelancer._id, clientId: priya._id,
      title: "Brand review call",     date: dt(1),  time: "10:00", duration: 60, status: "Confirmed",
    },
    {
      freelancerId: freelancer._id, clientId: marcus._id,
      title: "Website kickoff",       date: dt(2),  time: "14:00", duration: 45, status: "Confirmed",
    },
    {
      freelancerId: freelancer._id, clientId: liu._id,
      title: "Revision walkthrough",  date: dt(5),  time: "11:00", duration: 30, status: "Confirmed",
    },
  ]);
  console.log("📆  Appointments created");

  console.log(`
✅  Seed complete!

─────────────────────────────────────────────────────────────
  FREELANCER LOGIN
    Email:    alex@freelance.io
    Password: password123

  CLIENT LOGINS
    Priya Sharma  →  priya@techcorp.com  / password123
    Marcus Webb   →  marcus@webbauto.com / password123
    Liu Chen      →  liu@startupx.io    / password123
─────────────────────────────────────────────────────────────
  `);

  await mongoose.connection.close();
}

seed().catch(err => {
  console.error("Seed failed:", err);
  process.exit(1);
});
