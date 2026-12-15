import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

export const agreements = [
  {
    key: "terms",
    title: "Terms and Conditions",
    lines: [
      "Camflea Terms of Service \u2014 Last Updated: March 7, 2025",
      'Acceptance of Terms \u2014 By accessing or using Camflea, you agree to comply with these Terms of Service ("Terms"). If you disagree, do not use the app.',
      "Eligibility \u2014 You must be at least 17 years old and a verified student with a valid school email address. By creating an account, you confirm your identity and eligibility.",
      "Account Responsibilities \u2014 You are responsible for maintaining the confidentiality of your account and password. Notify Camflea immediately of unauthorized use or security breaches.",
      "Acceptable Use \u2014 You agree not to post prohibited items (e.g., weapons, illegal substances), harass, scam, impersonate other users, or violate laws and intellectual property rights.",
      "Intellectual Property \u2014 Camflea owns all app content (e.g., logos, code). You retain ownership of your posted content but grant Camflea a license to display it.",
      'Disclaimers \u2014 The app is provided "as is." We do not guarantee uninterrupted or error-free service. Camflea is not responsible for transactions between users.',
      "Limitation of Liability \u2014 Camflea is not liable for indirect damages (e.g., lost profits), user disputes, or third-party actions.",
      "Termination \u2014 We reserve the right to suspend or terminate accounts violating these Terms.",
      "Governing Law \u2014 Governed by the laws of the Philippines.",
      "Changes to Terms \u2014 We may update these Terms. Continued use constitutes acceptance. Contact: 202312288@gordoncollege.edu.ph",
    ],
  },
  {
    key: "privacypolicy",
    title: "Privacy Policy",
    lines: [
      "CamFlea Privacy Policy",
      "Last Updated: March 7, 2025",
      "Data We Collect: Account Information (School email, real name, campus, profile picture). Transaction Data (Item listings, messages, ratings). Usage Data (Search queries, device information, e.g., IP address).",
      "How We Use Data: Provide, improve, and personalize the app. Enforce security (e.g., MFA, fraud detection). Comply with legal obligations.",
      "Data Sharing: Third-Party Services (Algolia - search, Dialogflow - chatbot, transactional email delivery - account security). Legal Compliance: Disclose data if required by law.",
      "Data Security: Encrypt sensitive data (e.g., passwords). Regular security audits.",
      "Your Rights: Access, correct, or delete your data. Opt out of non-essential communications.",
      "Data Retention: Retain data as long as your account is active. Delete data upon request (exceptions apply for legal compliance).",
      "Children’s Privacy: CamFlea is designed for students aged 17+. We do not knowingly collect data from children under 17.",
      "Changes to Policy: Updates will be posted here. Continued use implies acceptance. \u2014 Contact: 202312288@gordoncollege.edu.ph",
    ],
  },
  {
    key: "rules",
    title: "Rules and Regulations",
    lines: [
      "Rules and Regulations of the Application",
      "It is important that as students of the institution, we must follow the following rules as they are written. Failure to follow any of them results in severe consequences.",
      "Warnable Offenses",
      "Failure to respond to messages within a reasonable timeframe (buyer or seller ignores messages but not intentionally ghosting deals).",
      "Buyer/seller cancels once without explanation.",
      "First offense of inappropriate language or rude behavior in chat.",
      "Selling food.",
      "Low-quality or unclear item photos.",
      "Slightly incomplete item descriptions.",
      "Posting in the wrong category.",
      "Mild spam behavior.",
      "Overpricing beyond reasonable student range (first offense).",
      "Use of aesthetic filters that slightly alter itemn color.",
      "Posting unrelated promotional content.",
      "Restrictable Offenses",
      "Repeated transaction cancellations without reason",
      "Posting misleading or inaccurate item details (wrong condition, wrong type, exaggerated claims).",
      "Ghosting a confirmed transaction (seller/buyer disappears after agreeing to meet).",
      "Price Manipulation (constantly changing prices after negotiations)",
      "Using multiple accounts, fake, or stolen identity (but still GC-verified emails).",
      "Second offense of inappropriate language or rude behavior in chat.",
      "Attempting to sell itemms that violate minor rules",
      "- Selling expired cosmetics",
      "- Selling semi-prohibited items that pose risk",
      "Refusing to follow meet-up guidelines",
      "- Forcing meet-up locations outside GC campus despite agreement",
      "- Refusing to meet in public/safe areas or insisting in unsafe/restricted areas",
      "Blocking a user immediately after negotiation.",
      "Using offensive item or username titles.",
      "Repeated minor violations.",
      "Banable Offenses",
      "Scamming or fraudulent transactions",
      "- Taking money without item delivery",
      "- Delivering counterfeit or fake items",
      "Harassment, threats, bullying, or discriminatory messages (proven by chat logs)",
      "Selling prohibited or dangerous items",
      "- Weapons, illegal substances, stolen goods",
      "- Hazardous materials",
      "- Academic cheating material",
      "Attempting to hack or exploit the system without proper approval",
      "- Manipulating OTP",
      "- Backend tampering",
      "- SQL Injection attempts",
      "Impersonating GC faculty, admin, or staff",
      "Doxxing a student",
      "Transaction fraud using third-party or off-platform schemes (phishing links)",
      "Attempting to acquire account access of anothr user",
      "Bypassing bans or restrictions",
      "Violation of GC policies",
      "Selling items in violation of GC policies",
      "Severe repeated moderate violations.",
      "Changes to Rules \u2014 We may update these rules. Continued use constitutes acceptance. Contact: 202312288@gordoncollege.edu.ph",
    ],
  },
] as const;

export function SignupAgreements() {
  return (
    <fieldset className="grid gap-2">
      <legend className="sr-only">Student agreements</legend>
      {agreements.map(({ key, title, lines }) => (
        <div key={key} className="flex items-center gap-2 text-sm">
          <input type="checkbox" required name={key} aria-label={"I agree to the " + title} />
          <span>
            I agree to the{" "}
            <Dialog>
              <DialogTrigger type="button" className="underline font-semibold">
                {title}
              </DialogTrigger>
              <DialogContent className="max-h-[80dvh] overflow-y-auto">
                <DialogTitle>{title}</DialogTitle>
                <DialogDescription>{lines[0]}</DialogDescription>
                {lines.slice(1).map((line, index) => (
                  <p key={index} className="text-sm leading-relaxed">
                    {line}
                  </p>
                ))}
              </DialogContent>
            </Dialog>
          </span>
        </div>
      ))}
    </fieldset>
  );
}
