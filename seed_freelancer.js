import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "./src/utils/db.js";
import User from "./src/models/User.model.js";
import ClientProfile from "./src/models/ClientProfile.model.js";
import Project from "./src/models/Project.model.js";
import Invoice from "./src/models/Invoice.model.js";

async function seed() {
  await connectDB();
  
  try {
    // 1. Find or create Freelancer
    let freelancer = await User.findOne({ email: "demo.freelancer@frelopro.com" });
    if (!freelancer) {
      freelancer = await User.create({
        name: "Demo Freelancer",
        email: "demo.freelancer@frelopro.com",
        password: "password123", 
        role: "freelancer",
        businessName: "Demo Architecture Studio",
        isActive: true,
        isVerified: true
      });
      console.log("Created demo freelancer.");
    } else {
      console.log("Demo freelancer already exists.");
    }

    // 2. Find Josiah's user account
    const josiah = await User.findOne({ email: "josiahdav@gmail.com" });
    if (!josiah) {
      console.log("Could not find user josiahdav@gmail.com!");
      process.exit(1);
    }
    console.log("Found Josiah's account:", josiah._id);

    // 3. Connect User -> Freelancer
    josiah.freelancerId = freelancer._id;
    await josiah.save({ validateBeforeSave: false });
    
    // 4. Create ClientProfile in Freelancer's rolodex
    let clientProfile = await ClientProfile.findOne({ email: "josiahdav@gmail.com", freelancerId: freelancer._id });
    if (!clientProfile) {
      clientProfile = await ClientProfile.create({
        freelancerId: freelancer._id,
        userId: josiah._id,
        name: josiah.name || "Josiah David",
        email: josiah.email,
        phone: "+1 555-0100",
        notes: "Connected via seed script",
        hasPortalAccess: true,
        portalInviteSent: true
      });
      console.log("Created ClientProfile for Josiah under Demo Freelancer.");
    } else {
      clientProfile.userId = josiah._id;
      clientProfile.hasPortalAccess = true;
      await clientProfile.save();
      console.log("Updated existing ClientProfile.");
    }
    
    // 5. Create some sample data
    const existingProject = await Project.findOne({ clientId: clientProfile._id });
    if (!existingProject) {
      const now = new Date();
      await Project.create({
        freelancerId: freelancer._id,
        clientId: clientProfile._id,
        name: "Modernist Villa Redesign",
        description: "Complete interior overhaul of the 1970s estate.",
        status: "In Progress",
        budget: 45000,
        deadline: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000), // +30 days
        tasks: [
          { text: "Initial Concept Arts", status: "Done", due: new Date(now.getTime() - 10 * 24 * 3600 * 1000) },
          { text: "Client Review", status: "Pending", due: new Date(now.getTime() + 2 * 24 * 3600 * 1000) },
          { text: "Final Draft Execution", status: "Pending", due: new Date(now.getTime() + 15 * 24 * 3600 * 1000) }
        ]
      });
      
      await Invoice.create({
        freelancerId: freelancer._id,
        clientId: clientProfile._id,
        projectId: null,
        invoiceNumber: "INV-2026-001",
        issueDate: now,
        dueDate: new Date(now.getTime() + 14 * 24 * 3600 * 1000),
        status: "Unpaid",
        items: [
          { description: "Architectural Retainer", quantity: 1, rate: 5000, amount: 5000 }
        ],
        amount: 5000,
        subtotal: 5000,
        tax: 0,
        discount: 0
      });
      console.log("Seeded a sample project and invoice.");
    }
    
    console.log("Done seeding and connecting!");
    process.exit(0);

  } catch (err) {
    console.error("Error:", err);
    process.exit(1);
  }
}

seed();
