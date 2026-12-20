import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url);
const { parseProfile, toPages } = (await jiti.import("../../scripts/scrape-bracu-cse-faculty.ts")) as typeof import("../../scripts/scrape-bracu-cse-faculty");

// The shape of a cse.bracu.ac.bd/faculty_profile page, trimmed to the parts the scraper reads
const html = `<html><body>
<h1 id="initial">XYZ</h1>
<div class="px-4"><p class="text-3xl">Dr. Test Person</p><p class="text-lg italic">Professor</p>
  <p class="inline-flex">test.person@bracu.ac.bd</p>
  <p>Websites</p><a href="https://example.edu/tp">site</a>
  <p>Address</p><p class="text-sm">CSE Department
  Room 4G23</p></div>
<a class="section-tab-link-btn">Biography</a><a class="section-tab-link-btn">Publication</a>
<div class="tab-view"><div class="ck-content"><p>${"Dr. Person studies graphs. ".repeat(60)}</p></div></div>
<div class="tab-view"><div class="ck-content"><ul><li>Paper one</li><li>Paper two</li></ul></div></div>
<div class="px-4"><h4>Thesis</h4><p class="text-sm font-semibold"> Accepting</p>
  <table><tr><td>As:</td><td><ul><li>Supervisor</li></ul></td></tr></table></div>
</body></html>`;

describe("BRACU CSE faculty scraper", () => {
  const f = parseProfile("https://cse.bracu.ac.bd/faculty_profile/1/x", html);

  it("reads the contact card", () => {
    assert.equal(f.name, "Dr. Test Person");
    assert.equal(f.initial, "XYZ");
    assert.equal(f.designation, "Professor");
    assert.equal(f.email, "test.person@bracu.ac.bd");
    assert.deepEqual(f.websites, ["https://example.edu/tp"]);
    assert.equal(f.address, "CSE Department, Room 4G23");
  });

  it("reads the tabs and thesis card", () => {
    assert.deepEqual(f.sections.map(([t]) => t), ["Biography", "Publication", "Thesis supervision"]);
    assert.match(f.sections[1][1], /Paper one\nPaper two/);
    assert.match(f.sections[2][1], /status: Accepting/);
  });

  it("splits into pages that fit one chunk and all name the person", () => {
    const pages = toPages(f);
    assert.ok(pages.length > 2, "the long biography is split");
    for (const [, text] of pages) {
      assert.ok(text.length <= 1200, `page of ${text.length} chars`);
      assert.match(text, /Dr\. Test Person \(initial XYZ\)/);
    }
  });
});
