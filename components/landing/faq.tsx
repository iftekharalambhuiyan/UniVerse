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
    "Students at 183+ universities in Bangladesh, plus employers and advertisers via dedicated Sign in / Sign up tabs.",
  ],
  [
    "How do I verify my student account?",
    "Verify with your university email OTP, or upload both sides of your student ID. Your ID stays strictly private.",
  ],
  [
    "Who can see my listings and profile?",
    "Housing listings only show to the universities you pick. Use Profile Preview to see what peers and recruiters see.",
  ],
  [
    "What is Dishari AI?",
    "Dishari answers questions from your university's official handbooks and notices in plain words—and never guesses when info is missing.",
  ],
  [
    "Is UniVerse free for students?",
    "Yes. Student Basic is free forever. Optional Student Pro adds more AI credits and storage via bKash, Nagad, or Rocket.",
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
