import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Shield, Gavel, Mail } from "lucide-react";
import { ANIRBAN } from "@/lib/anirban";
import { PageHeader } from "@/components/ui/page-header";

export default function TermsOfServicePage() {
  return (
    <>
      <Helmet>
        <title>Terms of Service - Biral Bari</title>
        <meta
          name="description"
          content="Review Biral Bari's terms of service for platform use, user responsibilities, and service conditions."
        />
      </Helmet>


      <main className="min-h-screen">
        <PageHeader title="Terms of Service">
          These terms define platform usage, responsibilities, and service conditions for Biral Bari users.
        </PageHeader>

        <div className="container mx-auto px-4 py-12">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Legal Pages</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <Link href="/privacy-policy" className="block text-neutral-600 hover:text-primary">Privacy Policy</Link>
                  <Link href="/terms-of-service" className="block font-semibold text-primary">Terms of Service</Link>
                  <Link href="/cookie-policy" className="block text-neutral-600 hover:text-primary">Cookie Policy</Link>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Support</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-neutral-600">
                  For terms-related questions, call <span className="font-medium text-primary">{ANIRBAN.sanctuary.phone}</span>.
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6 lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-xl">
                    <FileText className="h-5 w-5 text-primary" />
                    Use of Biral Bari
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-neutral-700">
                  By using Biral Bari, you agree to provide accurate information and use the platform in a
                  lawful, respectful, and responsible way.
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-xl">
                    <Shield className="h-5 w-5 text-primary" />
                    User Responsibilities
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-neutral-700">
                  Users are responsible for account security, truthful content, and respectful conduct.
                  Violations may result in account restrictions.
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-xl">
                    <Gavel className="h-5 w-5 text-primary" />
                    Service Availability
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-neutral-700">
                  We strive to keep services reliable and available, but uninterrupted access cannot be
                  guaranteed in all circumstances.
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
                  Questions about these terms? Call <strong>{ANIRBAN.sanctuary.phone}</strong>. Last updated: February 16, 2026.
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>

    </>
  );
}
