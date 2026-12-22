import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Cookie, SlidersHorizontal, Shield, Mail } from "lucide-react";
import { ANIRBAN } from "@/lib/anirban";
import { PageHeader } from "@/components/ui/page-header";

export default function CookiePolicyPage() {
  return (
    <>
      <Helmet>
        <title>Cookie Policy - Biral Bari</title>
        <meta
          name="description"
          content="Learn how Biral Bari uses cookies and similar technologies to improve functionality and user experience."
        />
      </Helmet>
   

      <main className="min-h-screen">
        <PageHeader title="Cookie Policy">
          Understand how Biral Bari uses cookies and similar technologies to improve your experience.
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
                  <Link href="/terms-of-service" className="block text-neutral-600 hover:text-primary">Terms of Service</Link>
                  <Link href="/cookie-policy" className="block font-semibold text-primary">Cookie Policy</Link>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Cookie Questions</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-neutral-600">
                  Need more details? Call the trust on <span className="font-medium text-primary">{ANIRBAN.sanctuary.phone}</span>.
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6 lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-xl">
                    <Cookie className="h-5 w-5 text-primary" />
                    What Are Cookies?
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-neutral-700">
                  Cookies are small text files stored on your device that help the website remember
                  preferences and support core functionality.
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-xl">
                    <Shield className="h-5 w-5 text-primary" />
                    How Biral Bari Uses Cookies
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-neutral-700">
                  We use cookies to keep sessions active, improve reliability, and understand how users
                  interact with the platform.
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-xl">
                    <SlidersHorizontal className="h-5 w-5 text-primary" />
                    Managing Preferences
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-neutral-700">
                  You can manage cookies through browser settings. Disabling some cookies may reduce
                  feature availability.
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
                  For cookie-policy questions, call <strong>{ANIRBAN.sanctuary.phone}</strong>. Last updated: February 16, 2026.
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>

    </>
  );
}
