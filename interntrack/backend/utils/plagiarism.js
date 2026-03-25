const normalizeText = (text = '') =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const tokenSet = (text = '') => new Set(normalizeText(text).split(' ').filter(Boolean));

const jaccardSimilarity = (a = '', b = '') => {
  const setA = tokenSet(a);
  const setB = tokenSet(b);

  if (!setA.size && !setB.size) return 0;

  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection += 1;
  }

  const union = setA.size + setB.size - intersection;
  return union ? intersection / union : 0;
};

const similarityPercent = (a, b) => Math.round(jaccardSimilarity(a, b) * 100);

const getPlagiarismInsightForLog = (log, allLogs) => {
  let best = {
    similarityPercent: 0,
    type: null,
    matchedLogId: null,
    matchedStudentName: null,
  };

  for (const candidate of allLogs) {
    if (candidate.id === log.id) continue;

    const sameWeekOtherStudent =
      Number(candidate.weekNumber) === Number(log.weekNumber) && Number(candidate.studentId) !== Number(log.studentId);
    const ownPreviousWeek =
      Number(candidate.studentId) === Number(log.studentId) && Number(candidate.weekNumber) < Number(log.weekNumber);

    if (!sameWeekOtherStudent && !ownPreviousWeek) continue;

    const score = similarityPercent(log.description, candidate.description);
    if (score > best.similarityPercent) {
      best = {
        similarityPercent: score,
        type: sameWeekOtherStudent ? 'cross_student' : 'self_repeat',
        matchedLogId: candidate.id,
        matchedStudentName: candidate.studentName || null,
      };
    }
  }

  return {
    ...best,
    flagged: best.similarityPercent >= 70,
  };
};

module.exports = { getPlagiarismInsightForLog, similarityPercent };
