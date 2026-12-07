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
    "Who can join?",
    "Any student at a university in Bangladesh. Sign up with your university email, or verify with your student ID if your university doesn't issue one.",
  ],
  [
    "My university doesn't give me a student email",
    "Upload a photo of your student ID. A moderator reviews it, and the scan stays private.",
  ],
  [
    "Who can see my room listing?",
    "Only students of the universities you pick when you post it, even if someone has the link.",
  ],
  [
    "What is Dishari?",
    "Dishari, Bangla for \"the one who shows the way\", answers questions from your university's official documents and cites the page. If the documents don't say, neither does Dishari.",
  ],
  [
    "Is it free?",
    "Yes, UniVerse is completely free for students. Student-to-student deals happen in person—no money moves between students through the app. Only employers and universities pay for institutional tools.",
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
