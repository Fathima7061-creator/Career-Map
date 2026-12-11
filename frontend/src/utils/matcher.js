import careerData from "../data/careerData.json";

export const COURSES = careerData.courses || [];

function specializationKeywords(specialization) {
  if (!specialization) return [];
  const stopWords = new Set(["and", "the", "for", "with", "in", "of", "to"]);
  return specialization
    .replace(/[&/]/g, " ")
    .split(/\s+/)
    .map((t) => t.replace(/[(),]/g, "").trim().toLowerCase())
    .filter((t) => t.length > 1 && !stopWords.has(t));
}

export function matchProfile(profile) {
  const course = COURSES.find((c) => c.id === profile.courseId);
  if (!course) {
    return { found: false, error: "Please select a valid course." };
  }

  const userSkills = (profile.skills || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const spec = (profile.specialization || "").trim();
  const exp = (profile.experience || "Fresher").trim();
  const sector = (profile.preferredSector || "All").trim();
  const loc = (profile.preferredLocation || "").trim().toLowerCase();
  const specTokens = specializationKeywords(spec);

  let jobs = (course.jobs || []).filter(
    (j) =>
      (sector === "All" || j.sector === sector) &&
      (!exp || (j.experience_levels || []).includes(exp))
  );

  let relaxed = false;
  if (!jobs.length) {
    relaxed = true;
    jobs = [...(course.jobs || [])];
  }

  const scoredJobs = jobs
    .map((job) => {
      const required = job.required_skills || [];
      const matchedSkills = required.filter((req) =>
        userSkills.some((u) => req.toLowerCase().includes(u) || u.includes(req.toLowerCase()))
      );
      const missingSkills = required.filter((req) => !matchedSkills.includes(req));

      let score = 50;
      if (required.length) {
        score += userSkills.length
          ? Math.round(35 * (matchedSkills.length / required.length))
          : 15;
      }
      if (!exp || (job.experience_levels || []).includes(exp)) score += 10;
      if (sector === "All" || job.sector === sector) score += 5;

      if (specTokens.length) {
        const text = `${job.title} ${job.description} ${required.join(" ")}`.toLowerCase();
        if (specTokens.some((t) => text.includes(t))) score += 5;
      }

      return {
        ...job,
        match_score: Math.min(score, 100),
        matched_skills: matchedSkills,
        missing_skills: missingSkills,
      };
    })
    .sort((a, b) => b.match_score - a.match_score);

  const fallbackRoles = (course.jobs || []).map((j) => j.title).slice(0, 3);
  const organizations = (course.organizations || [])
    .map((org) => {
      const locs = org.locations || [];
      const locMatch =
        !loc ||
        locs.some(
          (l) => l.toLowerCase().includes(loc) || l.toLowerCase().includes("pan-india")
        );
      const rawRoles = org.roles_hired || org.hiring_roles || fallbackRoles;
      const specMatchedRoles = specTokens.length
        ? rawRoles.filter((r) => specTokens.some((t) => r.toLowerCase().includes(t)))
        : [];
      const orderedRoles = [
        ...specMatchedRoles,
        ...rawRoles.filter((r) => !specMatchedRoles.includes(r)),
      ];

      return {
        ...org,
        industry: org.industry || org.type || "Enterprise",
        roles_hired: orderedRoles,
        specialization_matched_roles: specMatchedRoles,
        eligibility_note: org.eligibility_note || org.hiring_mode || "Check official careers portal",
        careers_url: org.careers_url || org.website || "",
        location_match: locMatch,
      };
    })
    .sort(
      (a, b) =>
        Number(b.location_match) - Number(a.location_match) ||
        b.specialization_matched_roles.length - a.specialization_matched_roles.length
    );

  return {
    found: true,
    relaxed,
    profile: {
      name: (profile.name || "").trim() || "Candidate",
      courseName: course.name,
      specialization: spec,
      graduationYear: profile.graduationYear || "",
      academicScore: (profile.academicScore || "").trim(),
      experience: exp,
      preferredLocation: (profile.preferredLocation || "").trim() || "Pan-India",
    },
    jobs: scoredJobs,
    organizations,
  };
}
