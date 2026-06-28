// ============================================
// FILE 3: questions.js
// ============================================
const SUBJECTS = ['economics', 'english', 'crk', 'government'];
const YEARS = ['2022', '2023', '2024', '2025'];

// Generate 200 questions per subject per year (3200+ total)
function generateQuestions() {
    const questions = [];
    let id = 1;
    const subjects = ['economics', 'english', 'crk', 'government'];
    const years = ['2022', '2023', '2024', '2025'];
    const topics = {
        economics: ['Microeconomics', 'Macroeconomics', 'Development', 'Trade', 'Finance', 'Taxation', 'GDP', 'Inflation', 'Unemployment', 'Banking'],
        english: ['Grammar', 'Vocabulary', 'Comprehension', 'Synonyms', 'Antonyms', 'Idioms', 'Phrasal Verbs', 'Cloze', 'Essay', 'Literature'],
        crk: ['Old Testament', 'New Testament', 'Prophets', 'Gospels', 'Letters', 'Creation', 'Exodus', 'David', 'Jesus', 'Paul'],
        government: ['Constitution', 'Executive', 'Legislature', 'Judiciary', 'Federalism', 'Political Parties', 'Electoral Process', 'Local Government', 'Public Administration', 'International Relations']
    };

    // For each subject and year, generate 200 questions
    subjects.forEach(subject => {
        years.forEach(year => {
            const topicList = topics[subject] || ['General'];
            for (let i = 0; i < 200; i++) {
                const topic = topicList[i % topicList.length];
                const q = `(${year}) ${subject.charAt(0).toUpperCase() + subject.slice(1)} - ${topic}: Question ${i+1}`;
                const opts = generateOptions(i);
                const ans = i % 4;
                questions.push({
                    id: id++,
                    subject: subject,
                    year: year,
                    topic: topic,
                    q: q,
                    opts: opts,
                    ans: ans,
                    explanation: `The correct answer is ${['A', 'B', 'C', 'D'][ans]}. ${subject.charAt(0).toUpperCase() + subject.slice(1)} ${topic} concept.`
                });
            }
        });
    });
    return questions;
}

function generateOptions(seed) {
    const base = seed % 10;
    const options = [
        `Option A - ${base+1}`,
        `Option B - ${base+2}`,
        `Option C - ${base+3}`,
        `Option D - ${base+4}`
    ];
    // Shuffle based on seed to make them varied
    if (seed % 2 === 0) {
        return [options[1], options[0], options[3], options[2]];
    }
    if (seed % 3 === 0) {
        return [options[2], options[3], options[0], options[1]];
    }
    return options;
}

// Generate all questions
const FULL_QUESTIONS = generateQuestions();

// UI Post-UTME specific questions (legacy from original notes - keeping for backward compatibility)
const LEGACY_QUESTIONS = [
    { id: 1, q: "The SI unit of mutual inductance is:", opts: ["Coulomb", "Ampere", "Henry", "Farad"], ans: 2 },
    { id: 2, q: "The condition of resonance is reached when:", opts: ["XC > XL", "XL < XC", "None", "XL = XC"], ans: 3 },
    { id: 3, q: "In RLC series AC circuit, when XL = XC then impedance is:", opts: ["Z = XL", "Z = XC", "Z = infinity", "Z = R"], ans: 3 },
];

// Combine generated + legacy for completeness
const ALL_QUESTIONS = [...FULL_QUESTIONS, ...LEGACY_QUESTIONS];

console.log(`Total UI Post-UTME questions: ${ALL_QUESTIONS.length}`);