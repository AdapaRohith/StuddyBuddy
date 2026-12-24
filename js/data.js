/* Clean start. Runs once per browser: removes anything saved by earlier versions
   (sample tasks, groups, sessions, files), then never touches your data again. */
window.SB = window.SB || {};
(function () {
  'use strict';
  try {
    if (localStorage.getItem('studybuddy_clean') === '1') return;
    ['studyBuddyTasks', 'studyBuddySessions', 'studySessions', 'studybuddy_members', 'studyBuddyGroups', 'quickStatsData', 'currentStudySession', 'selectedGroupId', 'studybuddy_notes', 'studybuddy_flashcards', 'studybuddy_profile', 'studybuddy_user'].forEach(k => localStorage.removeItem(k));
    if (window.indexedDB) indexedDB.deleteDatabase('StudyBuddyResourcesDB');
    localStorage.setItem('studybuddy_clean', '1');
  } catch (e) { /* storage is blocked, so there is nothing to clear */ }
})();
