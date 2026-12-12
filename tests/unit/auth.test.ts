import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url);
const { checkProfile, EMAIL, GENDERS, MIN_PASSWORD, USERNAME } =
  await jiti.import<typeof import("../../lib/auth")>("../../lib/auth");

const validProfile = {
  name: "Tanvir Ahmed",
  username: "tanvir_01",
  gender: "Male",
  university: "BUET",
  email: "tanvir@buet.ac.bd",
  department: "CSE",
  year: "2nd year",
  password: "strongpassword123",
  confirm: "strongpassword123",
};

describe("auth validation", () => {
  it("accepts a complete valid profile", () => {
    assert.deepEqual(checkProfile(validProfile), {});
  });

  it("requires name, username, gender, university, email, department, year, password, confirm", () => {
    const errors = checkProfile({
      name: "A",
      username: "Bad User!",
      gender: "",
      university: "",
      email: "not-an-email",
      department: " ",
      year: "",
      password: "short",
      confirm: "mismatch",
    });
    assert.ok(errors.name);
    assert.ok(errors.username);
    assert.ok(errors.gender);
    assert.ok(errors.university);
    assert.ok(errors.email);
    assert.ok(errors.department);
    assert.ok(errors.year);
    assert.ok(errors.password);
    assert.ok(errors.confirm);
  });

  it("enforces regex and constant invariants", () => {
    assert.ok(GENDERS.includes("Male"));
    assert.ok(GENDERS.includes("Female"));
    assert.equal(MIN_PASSWORD, 8);
    assert.equal(EMAIL.test("student@du.ac.bd"), true);
    assert.equal(EMAIL.test("invalid"), false);
    assert.equal(USERNAME.test("sadia.99"), true);
    assert.equal(USERNAME.test("ab"), false);
  });
});
