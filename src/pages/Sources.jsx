import { ExternalLink } from "lucide-react";

const GROUPS = [
  ["Format and the repo task", [
    ["HackerRank: Preparing for your Amazon OA (official)", "https://candidatesupport.hackerrank.com/articles/1494260168-preparing-for-your-amazon-oa"],
    ["FastPrep: Amazon OA, what it tests (2026)", "https://www.fastprep.io/experience/amazon-oa-what-it-tests-2026-part-1-of-5-48yclpnezu"],
    ["FastPrep: Nov 2026 OA reports with the AI repo task", "https://www.fastprep.io/experience/amazon-swe-oa-with-ai-coding-1-experience-ksxo0196lx"],
    ["Bugnik: the Amazon OA code repository question", "https://bugnik.com/guides/amazon-oa-code-repository-question"],
    ["aicodinginterview: AI-assisted OA format", "https://aicodinginterview.com/blog/amazon-oa-ai-assisted-coding/"],
    ["aicodinginterview: 49 candidate reports", "https://aicodinginterview.com/interviews/amazon/"],
    ["PracHub: AI-assisted OA guide", "https://prachub.com/resources/amazon-ai-assisted-coding-oa-guide-2026-repository-bugs-ai-prompts-and-hidden-tests"],
    ["PracHub: 2027 SDE intern OA", "https://prachub.com/resources/amazon-sde-intern-oa-2027-coding-mern-debugging-work-style-and-what-comes-next"],
    ["GitHub: DebuggingPractice (two DRF practice repos)", "https://github.com/KerryJin0917/DebuggingPractice"],
  ]],
  ["2027-cycle intern reports (LeetCode Discuss)", [
    ["1 Sep 2026 · SDE intern OA (Delivery Logs and Secure Warehouses)", "https://leetcode.com/discuss/post/8495014/amazon-sde-intern-oa-by-qoyvkzgtpy-qpms/"],
    ["11 Sep 2026 · SDE Internship 2027 OA experience", "https://leetcode.com/discuss/post/8516494/amazon-sde-internship-2027-oa-experience-54ub/"],
    ["15 Sep 2026 · SDE intern OA (Make Power Non-Decreasing; support-desk Django repo)", "https://leetcode.com/discuss/post/8523471/amazon-sde-intern-oa-experience-by-kevin-4hnn/"],
    ["15 Oct 2026 · SDE I intern, 2027 batch (OA and interview)", "https://leetcode.com/discuss/post/8573198/amazon-sde-i-intern-interview-experience-4cfj/"],
    ["25 Oct 2026 · SDE-1 intern OA", "https://leetcode.com/discuss/post/8588913/amazon-sde-1-intern-oa-experience-by-adi-vhx3/"],
    ["FastPrep: 'Repair MovieDB Reviews and Ratings' task", "https://www.fastprep.io/project-coding/amazon-repair-moviedb-reviews"],
  ]],
  ["Coding questions", [
    ["FastPrep: new-grad OA problems (62)", "https://www.fastprep.io/experience/amazon-new-grad-oa-problems-every-task-we-have-part-3-of-5-4kfhfml0fd"],
    ["FastPrep: intern OA problems (61)", "https://www.fastprep.io/experience/amazon-intern-oa-problems-every-task-we-have-part-2-of-5-5uptmq96nu"],
    ["StealthCoder: 441 reported Amazon OA questions", "https://www.stealthcoder.app/oa/company/amazon"],
    ["inbyte: Amazon OA problems", "https://www.inbyte.org/interview/amazon"],
    ["aonecode: Amazon OA questions", "https://aonecode.com/amazon-online-assessment-questions"],
    ["oavoservice: 2026 intern OA", "https://oavoservice.com/en/articles/amazon-oa-2026-intern-permutation-server-redirect"],
  ]],
  ["Work simulation and style", [
    ["Amazon Leadership Principles (official)", "https://www.amazon.jobs/content/en/our-workplace/leadership-principles"],
    ["Amazon assessments page (official)", "https://www.amazon.jobs/assessments"],
    ["Game Assessment Prep: Amazon simulation format", "https://www.gameassessmentprep.com/employers/amazon"],
  ]],
];

const EXTRA = [
  ["Multi-source BFS (Grid Inconvenience)", [["Rotting Oranges", "rotting-oranges"], ["01 Matrix", "01-matrix"], ["As Far from Land as Possible", "as-far-from-land-as-possible"]]],
  ["Binary search on the answer", [["Capacity To Ship Packages", "capacity-to-ship-packages-within-d-days"], ["Koko Eating Bananas", "koko-eating-bananas"]]],
  ["Two-string DP (Merge Conflicts)", [["Interleaving String", "interleaving-string"], ["Longest Common Subsequence", "longest-common-subsequence"]]],
  ["Prefix sums on a circle", [["Gas Station", "gas-station"], ["Min Moves to Equal Array Elements II", "minimum-moves-to-equal-array-elements-ii"]]],
  ["Bits, greedily", [["Largest Combination With Bitwise AND > 0", "largest-combination-with-bitwise-and-greater-than-zero"], ["Bitwise AND of Numbers Range", "bitwise-and-of-numbers-range"]]],
  ["Heaps and simulation", [["Total Cost to Hire K Workers", "total-cost-to-hire-k-workers"], ["Furthest Building You Can Reach", "furthest-building-you-can-reach"]]],
  ["Sliding window", [["Max Consecutive Ones III", "max-consecutive-ones-iii"], ["Maximum Coins From K Consecutive Bags", "maximum-coins-from-k-consecutive-bags"]]],
  ["Intervals and counting", [["Insert Interval", "insert-interval"], ["Total Appeal of a String", "total-appeal-of-a-string"], ["H-Index", "h-index"]]],
];

export default function Sources() {
  return (
    <div className="page">
      <header className="page-head">
        <p className="eyebrow">Where this came from</p>
        <h1>Sources and extra practice</h1>
        <p className="lede">Your invite email and HackerRank's guide are official. Everything else is 2026 candidate reports gathered by prep sites, so treat specifics as likely, not guaranteed. Problem statements and repos here were written fresh from those reports; none of it is Amazon's material. These links need internet; everything else in the app works offline.</p>
      </header>
      <div className="grid-2">
        {GROUPS.map(([g, links]) => (
          <div key={g} className="card stack">
            <h3>{g}</h3>
            <ul className="clean small">{links.map(([t, u]) => <li key={u}><a href={u} target="_blank" rel="noreferrer">{t} <ExternalLink size={11} /></a></li>)}</ul>
          </div>
        ))}
        <div className="card stack">
          <h3>Extra reps on LeetCode, by pattern</h3>
          {EXTRA.map(([g, items]) => (
            <p key={g} className="small"><b>{g}:</b> {items.map(([t, s], k) => <span key={s}>{k ? " · " : ""}<a href={`https://leetcode.com/problems/${s}/`} target="_blank" rel="noreferrer">{t}</a></span>)}</p>
          ))}
          <p className="small"><b>Contiguous blocks (Get Minimum Amount):</b> <a href="https://codeforces.com/problemset/problem/1209/G1" target="_blank" rel="noreferrer">Codeforces 1209G1 Into Blocks</a></p>
        </div>
      </div>
    </div>
  );
}
