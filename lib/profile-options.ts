// Shared by the settings form and the server's validation (lib/server/profile.ts)
export const LOOKING_FOR = ["Hackathon team", "Research", "Study group", "Startup", "Internship", "Mentor", "Friends"];

// Suggestions shown under the skills, interests and languages fields; anything else can still be typed.
export const SKILL_OPTIONS = [
  "Python", "JavaScript", "TypeScript", "Java", "C++", "C", "C#", "Go", "Rust", "SQL", "HTML & CSS", "React", "Next.js", "Node.js",
  "Django", "Flutter", "Android", "Git", "Linux", "Docker", "Machine learning", "Deep learning", "Data analysis", "Statistics", "MATLAB",
  "Arduino", "Embedded systems", "PCB design", "Circuit design", "Verilog", "AutoCAD", "SolidWorks", "3D printing", "Robotics", "ROS",
  "UI/UX design", "Figma", "Photoshop", "Illustrator", "Video editing", "Content writing", "Public speaking", "Excel", "Project management",
  "Digital marketing", "Accounting", "Research writing", "Teaching",
];
export const INTEREST_OPTIONS = [
  "Hackathons", "Competitive programming", "Open source", "Startups", "AI", "Robotics", "Cybersecurity", "Game development", "Web development",
  "Mobile apps", "Research", "Photography", "Music", "Football", "Cricket", "Gaming", "Reading", "Debate", "Volunteering", "Travel", "Cooking",
  "Entrepreneurship", "Finance", "Design",
];
export const LANGUAGE_OPTIONS = ["Bangla", "English", "Hindi", "Urdu", "Arabic", "Chittagonian", "Sylheti", "French", "German", "Japanese", "Chinese", "Korean"];

/** The week as My Routine shows it: Bangladesh's week starts on Sunday */
export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
