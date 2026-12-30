import { describe, expect, it } from "vitest";
import { vendorKycSchema, vendorLoginSchema, vendorRegisterSchema } from "@/validations/schemas";
import {
  isVendorApprovedAndActive,
  maskAccountNumber,
  maskPanNumber,
  normalizeVendorAccountStatus,
} from "@/lib/vendor-auth";

describe("Vendor onboarding validation & security helpers", () => {
  it("validates vendor registration schema and rejects weak password or invalid phone", () => {
    expect(
      vendorRegisterSchema.safeParse({
        fullName: "Priya Verma",
        email: "store@example.com",
        phone: "9876543210",
        businessName: "UrbanStyle India",
        businessType: "Proprietorship",
        businessAddress: "22 Linking Road, Bandra West",
        city: "Mumbai",
        password: "Strong@1234",
        confirmPassword: "Strong@1234",
      }).success,
    ).toBe(true);

    expect(
      vendorRegisterSchema.safeParse({
        fullName: "Priya Verma",
        email: "store@example.com",
        phone: "12345",
        businessName: "UrbanStyle India",
        businessType: "Proprietorship",
        businessAddress: "22 Linking Road",
        city: "Mumbai",
        password: "weak",
        confirmPassword: "weak",
      }).success,
    ).toBe(false);
  });

  it("supports email or mobile identifier in vendor login schema", () => {
    expect(vendorLoginSchema.safeParse({ identifier: "vendor@example.com", password: "Password@1" }).success).toBe(true);
    expect(vendorLoginSchema.safeParse({ identifier: "9876543210", password: "Password@1" }).success).toBe(true);
    expect(vendorLoginSchema.safeParse({ identifier: "invalid", password: "Password@1" }).success).toBe(false);
  });

  it("validates KYC with optional GST and masks sensitive PAN & bank account numbers", () => {
    expect(
      vendorKycSchema.safeParse({
        storeName: "TechPulse Official",
        businessType: "Private Limited (Pvt Ltd)",
        panNumber: "ABCDE1234F",
        gstNumber: "",
        address: "Plot 18, Electronics Complex",
        city: "Pune",
        storeDescription: "Authorized multi-brand electronics & audio partner.",
        accountHolderName: "TechPulse Retail Pvt Ltd",
        accountNumber: "123456789012",
        ifscCode: "HDFC0001234",
        bankName: "HDFC Bank",
        upiId: "techpulse@hdfcbank",
      }).success,
    ).toBe(true);

    expect(maskPanNumber("ABCDE1234F")).toBe("AB******4F");
    expect(maskAccountNumber("123456789012")).toBe("XXXX XXXX 9012");
  });

  it("computes vendor lifecycle status and approval access correctly", () => {
    expect(normalizeVendorAccountStatus({ accountStatus: "active", approvalStatus: "approved" })).toBe("approved");
    expect(isVendorApprovedAndActive({ accountStatus: "active", approvalStatus: "approved" })).toBe(true);
    expect(isVendorApprovedAndActive({ accountStatus: "pending_kyc", approvalStatus: "pending_kyc" })).toBe(false);
    expect(isVendorApprovedAndActive({ accountStatus: "suspended", approvalStatus: "approved" })).toBe(false);
    expect(isVendorApprovedAndActive({ accountStatus: "under_review", approvalStatus: "under_review" })).toBe(false);
  });
});
