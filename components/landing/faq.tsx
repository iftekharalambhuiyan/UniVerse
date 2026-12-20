"use client";

import { MotionConfig } from "motion/react";
import { Plus } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/showcase/animateui/components/radix/accordion";

const faqs = [
  [
    "Who can join UniVerse?",
    "Any student at 49+ public, private, and international universities in Bangladesh can join as a student. Employers and campus promoters also have their own dedicated tabs inside Sign in and Sign up.",
  ],
  [
    "How does student verification work?",
    "Sign up with your official university email for instant OTP verification, or upload the front and back of your student ID if your university doesn't issue one. Both sides stay strictly private and are only used for verification.",
  ],
  [
    "What can I do on UniVerse besides posting?",
    "Use Spaces for class and club updates, real-time Messages for DMs and group chats, Deadlines with a calendar view and time reminders, My Routine, Notes & Shared Notes, 21+ in-browser Student Tools, Find Peers, Commute Groups with interactive maps, Accommodation with photo galleries, Marketplace, Lost & Found, and the Job Board.",
  ],
  [
    "Who can see my housing listing or profile details?",
    "Accommodation listings are visible only to students of the 1–3 universities you choose when posting. Your student ID, phone number, and private settings stay hidden—and you can use Profile Preview to see exactly how peers and recruiters view your profile.",
  ],
  [
    "What is Dishari AI?",
    "Dishari, Bangla for \"the one who shows the way\", answers questions from your university's official handbooks, notices, and fee schedules in plain words—and tells you when the documents don't cover an answer.",
  ],
  [
    "Is UniVerse free for students?",
    "Yes. Student Basic is free forever and includes every core campus feature. Student Pro is an optional upgrade with extended Dishari AI credits, extra storage, and added perks (with bKash, Nagad, and Rocket checkout). Employers and promoters use separate Recruiter and Promoter plans.",
  ],
  [
    "Can employers and advertisers use UniVerse?",
    "Yes. Switch to the Employer or Advertiser tab on Sign in / Sign up to access a dedicated dashboard for posting student jobs, reviewing applicants, or running capped campus promotions.",
  ],
  [
    "Does it work on mobile and in light mode?",
    "Yes. UniVerse is fully responsive across phones, tablets, and desktops with both light and dark liquid-glass themes, real-time message/request/notification badges, a built-in focus music player, and optional dashboard pets.",
  ],
];

/** Open item settles onto a blue accent panel; the plus turns into a close mark */
export function Faq() {
  return (
    <MotionConfig reducedMotion="user">
      <Accordion
        type="single"
        collapsible
        defaultValue={faqs[0][0]}
        className="flex flex-col gap-2"
      >
        {faqs.map(([q, a]) => (
          <AccordionItem
            key={q}
            value={q}
            className="group rounded-3xl px-6 transition-colors duration-300 data-[state=open]:bg-accent-bg"
          >
            <AccordionTrigger
              showArrow={false}
              className="items-center py-6 text-xl tracking-[-0.01em] hover:text-primary data-[state=open]:text-on-accent data-[state=open]:hover:text-on-accent data-[state=open]:focus-visible:outline-on-accent [&[data-state=open]>svg]:rotate-45 [&[data-state=open]>svg]:bg-on-accent [&[data-state=open]>svg]:text-accent-bg"
            >
              {q}
              <Plus
                aria-hidden
                className="size-8 shrink-0 rounded-full bg-body p-1.5 text-primary transition-[rotate,background-color,color] duration-200 ease-(--ease-out)"
                strokeWidth={1.75}
              />
            </AccordionTrigger>
            <AccordionContent className="text-lg group-data-[state=open]:text-on-accent/85">
              {a}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </MotionConfig>
  );
}
