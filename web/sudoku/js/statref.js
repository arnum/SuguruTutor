// The frozen reference time per move for Sudoku. NOT FITTED YET: a copy of Suguru's (tools/stats/fit_reference.py)
// until Sudoku exports exist; Focus only (Skill and Performance need a fitted reference). See tools/stats/README.md.
const STAT_REF = {
 "expert": 0.5,
 "lv": {
  "1": 0.3147,
  "3": 3.0192,
  "5": 3.918,
  "6": 3.3048,
  "7": 3.6815,
  "8": 3.8169,
  "9": 4.1394,
  "10": 4.2429,
  "11": 4.3354,
  "12": 4.4191
 },
 "p2Basic": 0.0855,
 "p3Basic": -0.1768,
 "p2Hard": 0.0418,
 "p3Hard": -0.3472,
 "pMoreBasic": -0.1881,
 "fill": 0.2115,
 "fill2": -0.8619,
 "sizeBasic": 0.3809,
 "sizeHard": 0.6733,
 "len": 0.1614,
 "gradeBasic": 0.0236,
 "gradeHard": -0.0008,
 "spread": 0.7329,
 "perGrade": 1.94,
 "gradeGame": 0.1306,
 "hardMid": 0.2167,
 "spreadHard": 1.2176,
 "readStart": {
  "focus": 1.1467,
  "time": 1.3173,
  "sd": 0.4391
 },
 "unfitted": "no Sudoku exports yet: the Suguru reference is used until they exist, and Skill and Performance are not shown"
};
