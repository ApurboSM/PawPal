import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ShieldCheck, Database, Lock, Mail } from "lucide-react";
import { ANIRBAN } from "@/lib/anirban";
import { PageHeader } from "@/components/ui/page-header";

export default function PrivacyPolicyPage() {
  return (
    <>
      <Helmet>
        <title>Privacy Policy - Biral Bari</title>
        <meta
          name="description"
          content="Read Biral Bari's privacy policy to understand how we collect, use, and protect your personal information."
        />
      </Helmet>


      <main className="min-h-screen">
        <PageHeader title="Privacy Policy">
          Learn how Biral Bari collects, uses, and protects your information while you use our platform.
        </PageHeader>

        <div className="container mx-auto px-4 py-12">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Legal Pages</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <Link href="/privacy-policy" className="block font-semibold text-primary">Privacy Policy</Link>
                  <Link href="/terms-of-service" className="block text-neutral-600 hover:text-primary">Terms of Service</Link>
                  <Link href="/cookie-policy" className="block text-neutral-600 hover:text-primary">Cookie Policy</Link>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Need Help?</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-neutral-600">
                  Questions about your data? Call us on <span className="font-medium text-primary">{ANIRBAN.sanctuary.phone}</span>.
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6 lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-xl">
                    <Database className="h-5 w-5 text-primary" />
                    Information We Collect
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-neutral-700">
                  We collect account details you provide (name, email, phone, profile data) and activity
                  data related to pet listings, applications, and appointments.
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-xl">
                    <ShieldCheck className="h-5 w-5 text-primary" />
                    How We Use Data
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-neutral-700">
                  Your data helps us provide core functionality, improve the platform experience,
                  communicate service updates, and maintain account security.
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-xl">
                    <Lock className="h-5 w-5 text-primary" />
                    Data Protection
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-neutral-700">
                  We implement security controls to reduce unauthorized access, alteration, and disclosure
                  of personal data.
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-xl">
                    <Mail className="h-5 w-5 text-primary" />
                    Contact
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-neutral-700">
                  For privacy questions, call us on <strong>{ANIRBAN.sanctuary.phone}</strong>. Last updated: February 16, 2026.
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>

    </>
  );
}
