// The frozen reference time per move for Sudoku. NOT FITTED YET: a copy of Suguru's (tools/stats/fit_reference.py)
// until Sudoku exports exist; Focus only (Skill and Performance need a fitted reference). See tools/stats/README.md.
const STAT_REF = {
 "expert": 0.5,
 "lv": {
  "1": 0.3322,
  "3": 3.1918,
  "5": 4.1028,
  "6": 3.4052,
  "7": 3.8644,
  "8": 4.0233,
  "9": 4.4916,
  "10": 4.613,
  "11": 4.7216,
  "12": 4.8198
 },
 "p2Basic": 0.0847,
 "p3Basic": -0.1836,
 "p2Hard": -0.0563,
 "p3Hard": -0.357,
 "pMoreBasic": -0.1707,
 "fill": 0.1605,
 "fill2": -0.7672,
 "sizeBasic": 0.3663,
 "sizeHard": 0.7163,
 "len": 0.0468,
 "gradeBasic": 0.0261,
 "gradeHard": -0.0572,
 "spread": 0.7278,
 "perGrade": 1.824,
 "gradeGame": 0.1387,
 "hardMid": 0.2279,
 "spreadHard": 1.2783,
 "readStart": {
  "focus": 1.1905,
  "time": 1.3268,
  "sd": 0.461
 },
 "unfitted": "no Sudoku exports yet: the Suguru reference is used until they exist, and Skill and Performance are not shown"
};
