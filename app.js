/*
Student Names: Diana Zhaksylyk, Aisha Baurzhankyzy, Kaireden Alikhan
Student IDs: 240116004, 240116054, 240116078
Course: PED 379 — Web Programming
Section: 03p
Assignment: Midterm 2 Project
*/
'use strict';

// Public book search needs no key. AI requests go through our local servers.
const OPEN_LIBRARY_API = 'https://openlibrary.org/search.json';
const AI_API_URL = '/api/ai/generate';
const AI_HEALTH_URL = '/api/ai/health';
const DEMO_RESOURCES_URL = 'assets/data/resources.json';
const STORAGE_KEY = 'eduspace-v1';
const ICONS = {
  profile: '<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
  classes: '<path d="m3 7 9-4 9 4-9 4-9-4Zm4 2v7c3 3 7 3 10 0V9M21 7v9"/>',
  schedule: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18m-14 4h2m4 0h2m-8 3h2"/>',
  gradebook: '<path d="M7 3h10a2 2 0 0 1 2 2v16H5V5a2 2 0 0 1 2-2Z"/><path d="m8 10 2 2 5-5m-7 9h8"/>',
  messages: '<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l-1 1v-9.5A8.5 8.5 0 0 1 11.5 3h1a8.5 8.5 0 0 1 8.5 8.5Z"/><path d="M7 11h10m-10 4h6"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  book: '<path d="M12 5C8 2 4 3 2 4v15c4-2 7-1 10 1 3-2 6-3 10-1V4c-2-1-6-2-10 1Zm0 0v15"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m3 6 9 7 9-7"/>',
  edit: '<path d="m14 5 5 5M4 20l5-1L21 7a2 2 0 0 0-5-5L4 14l-1 7Z"/>',
  refresh: '<path d="M20 7a9 9 0 1 0 1 9M20 3v5h-5"/>',
  external: '<path d="M14 3h7v7m0-7L10 14M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5"/>',
  file: '<path d="M14 2H5v20h14V7l-5-5Zm0 0v6h5M8 13h8m-8 4h6"/>',
  send: '<path d="m22 2-7 20-4-9-9-4 20-7ZM11 13 22 2"/>',
  alert: '<path d="m12 3 10 18H2L12 3Zm0 6v5m0 3v1"/>',
  spark: '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Zm7-1v4m-2-2h4"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',
};
const icon = (name, extra = '') => `<svg class="icon ${extra}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.file}</svg>`;
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
const initials = name => name.split(' ').map(part => part[0]).slice(0,2).join('');
const classes = [
  {id:'a2',name:'English A2',count:30,topic:'Basic Grammar',level:'BUILDING FOUNDATIONS',next:'Nov 24, 10:00',due:4,room:'Room 204'},
  {id:'b1',name:'English B1',count:35,topic:'Intermediate Conversation',level:'FINDING YOUR VOICE',next:'Nov 25, 14:00',due:6,room:'Room 302'},
  {id:'b2',name:'English B2',count:28,topic:'Advanced Writing',level:'GOING FURTHER',next:'Nov 27, 09:00',due:3,room:'Room 205'},
];
// One source of truth for the teacher calendar and each classroom calendar.
const recurringLessons = [
  {day:0,row:1,title:'Intermediate Conversation',time:'11:00 – 12:30',tag:'Lesson 6 · Room 302',id:'b1'},
  {day:1,row:0,title:'Basic Grammar',time:'10:00 – 11:30',tag:'Room 204',id:'a2'},
  {day:2,row:2,title:'Grammar Workshop',time:'14:00 – 15:30',tag:'Room 302',id:'b1'},
  {day:4,row:0,title:'Advanced Writing',time:'09:00 – 10:30',tag:'Room 205',id:'b2'},
  {day:4,row:3,title:'Listening Practice',time:'15:00 – 16:30',tag:'Room 302',id:'b1'},
];
const students = [
  {id:1,name:'Amir Ivanov',email:'amir.ivanov@example.edu',group:'b1',date:'Sep 12, 2025',progress:75,status:'Active',attendance:92,scores:[88,82,75,79,null]},
  {id:2,name:'Leila Chen',email:'leila.chen@example.edu',group:'b1',date:'Sep 14, 2025',progress:88,status:'Active',attendance:98,scores:[94,90,89,92,null]},
  {id:3,name:'Noah Martin',email:'noah.martin@example.edu',group:'b1',date:'Oct 01, 2025',progress:62,status:'Needs review',attendance:78,scores:[65,58,61,56,null]},
  {id:4,name:'Sofia Petrov',email:'sofia.petrov@example.edu',group:'b1',date:'Sep 18, 2025',progress:91,status:'Active',attendance:96,scores:[96,93,90,95,null]},
  {id:5,name:'Omar Haddad',email:'omar.haddad@example.edu',group:'b1',date:'Oct 06, 2025',progress:70,status:'Active',attendance:90,scores:[78,74,71,76,null]},
  {id:6,name:'Emma Wilson',email:'emma.wilson@example.edu',group:'b1',date:'Sep 15, 2025',progress:84,status:'Active',attendance:94,scores:[86,88,82,87,null]},
  {id:7,name:'Liam Park',email:'liam.park@example.edu',group:'b1',date:'Sep 20, 2025',progress:79,status:'Active',attendance:91,scores:[80,76,83,79,null]},
  {id:8,name:'Aisha Khan',email:'aisha.khan@example.edu',group:'b1',date:'Sep 22, 2025',progress:95,status:'Active',attendance:99,scores:[98,94,96,95,null]},
  {id:9,name:'Leo Garcia',email:'leo.garcia@example.edu',group:'b1',date:'Oct 03, 2025',progress:58,status:'Needs review',attendance:80,scores:[58,62,55,60,null]},
  {id:10,name:'Mila Brown',email:'mila.brown@example.edu',group:'b1',date:'Sep 19, 2025',progress:86,status:'Active',attendance:95,scores:[88,85,86,90,null]},
  {id:11,name:'Daniel Kim',email:'daniel.kim@example.edu',group:'b1',date:'Sep 25, 2025',progress:72,status:'Active',attendance:89,scores:[74,78,70,76,null]},
  {id:12,name:'Zara Ali',email:'zara.ali@example.edu',group:'b1',date:'Oct 05, 2025',progress:81,status:'Active',attendance:93,scores:[82,80,85,84,null]},
  {id:13,name:'Damir Sokolov',email:'damir.sokolov@example.edu',group:'a2',date:'Sep 10, 2025',progress:72,status:'Active',attendance:90,scores:[72,75,68,74,null]},
  {id:14,name:'Olivia Davis',email:'olivia.davis@example.edu',group:'a2',date:'Sep 12, 2025',progress:89,status:'Active',attendance:97,scores:[90,88,92,89,null]},
  {id:15,name:'Ethan Lee',email:'ethan.lee@example.edu',group:'a2',date:'Oct 02, 2025',progress:64,status:'Needs review',attendance:82,scores:[65,64,60,68,null]},
  {id:16,name:'Maya Evans',email:'maya.evans@example.edu',group:'b2',date:'Sep 11, 2025',progress:58,status:'Needs review',attendance:84,scores:[58,62,55,57,null]},
  {id:17,name:'Adam Miller',email:'adam.miller@example.edu',group:'b2',date:'Sep 15, 2025',progress:87,status:'Active',attendance:95,scores:[88,85,90,86,null]},
  {id:18,name:'Sara Ahmed',email:'sara.ahmed@example.edu',group:'b2',date:'Sep 16, 2025',progress:93,status:'Active',attendance:98,scores:[95,92,94,93,null]},
];
const seedMaterials = [
  {id:'conversation',title:'Lesson 6 — Intermediate Conversation',type:'PDF',date:'Nov 20, 2026',size:'Discussion slides & prompts',url:'assets/materials/lesson-6.pdf'},
  {id:'grammar',title:'Grammar Workshop Exercises',type:'DOCX',date:'Nov 18, 2026',size:'Practice worksheet · 10 exercises',url:'assets/materials/grammar-workshop.docx'},
  {id:'listening',title:'Listening Practice Transcript',type:'TXT',date:'Nov 22, 2026',size:'Dialogue & comprehension questions',url:'assets/materials/listening-practice.txt'},
];
const seedConversations = [
  {id:1,unread:2,messages:[{text:'Hi Ms. Karimova, could you clarify the final task for Lesson 6?',time:'09:18',sent:false},{text:'Of course. Please submit a two-minute dialogue using the expressions from today’s slides.',time:'09:31',sent:true},{text:'Thank you! I’ll submit it tonight.',time:'10:42',sent:false}]},
  {id:13,unread:1,messages:[{text:'Could we review the quiz tomorrow?',time:'Yesterday',sent:false}]},
  {id:2,unread:0,messages:[{text:'I have uploaded my grammar exercises. Thank you for the feedback!',time:'Yesterday',sent:false}]},
  {id:4,unread:0,messages:[{text:'The writing workshop was really helpful!',time:'Mon',sent:false}]},
];
let state = {profile:{name:'Amina Karimova',role:'English Language Teacher',bio:'English educator with 9 years of experience specializing in communicative learning, exam preparation, and inclusive classroom practice.'},grades:{},materials:[],conversations:structuredClone(seedConversations),extraGrades:{}};
let storageAvailable = true;
try {
  const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
  if (stored && typeof stored === 'object') {
    if (stored.profile && typeof stored.profile.name === 'string' && typeof stored.profile.bio === 'string') state.profile = {...state.profile,...stored.profile};
    if (stored.grades && typeof stored.grades === 'object') state.grades = stored.grades;
    if (Array.isArray(stored.materials)) state.materials = stored.materials.filter(item => item && typeof item.title === 'string' && safeURL(item.url));
    if (Array.isArray(stored.conversations) && stored.conversations.every(c => students.some(s => s.id === c.id) && Array.isArray(c.messages))) state.conversations = stored.conversations;
    if (stored.extraGrades && typeof stored.extraGrades === 'object') state.extraGrades = stored.extraGrades;
  }
} catch { storageAvailable = false; }
function persist() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  catch { storageAvailable = false; toast('Changes are kept for this session. Browser storage is unavailable.'); }
}
function safeURL(value) {
  if (typeof value !== 'string' || !value.trim()) return false;
  try { const url = new URL(value, location.href); return ['http:','https:'].includes(url.protocol) || (url.protocol === 'file:' && String(value).startsWith('assets/')); }
  catch { return false; }
}
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
let toastTimer;
function toast(message) {
  $('#toast').textContent = message;
  $('#toast').classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 4500);
}
function scoresFor(student) {
  const scores = state.grades[student.id];
  return Array.isArray(scores) && scores.length === 5 ? scores : student.scores;
}
function overall(student) {
  const scores = scoresFor(student).filter(score => score !== null);
  return scores.length ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : null;
}
function badge(text) {
  const type = /risk/i.test(text) ? 'risk' : /review/i.test(text) ? 'review' : 'active';
  return `<span class="status ${type}">${escapeHTML(text)}</span>`;
}
function avatar(student, large = false) {
  return student.id === 1 ? `<img class="avatar${large ? ' student-profile-avatar' : ''}" src="assets/images/image2.png" alt="${escapeHTML(student.name)}" width="${large ? 100 : 38}" height="${large ? 100 : 38}">` : `<span class="avatar avatar-${student.id % 4}${large ? ' student-profile-avatar' : ''}" aria-hidden="true">${initials(student.name)}</span>`;
}
function heading(title, subtitle = '', actions = '', eyebrow = '') {
  return `<div class="page-heading"><div class="heading-copy">${eyebrow ? `<div class="eyebrow">${eyebrow}</div>` : ''}<h1>${title}</h1>${subtitle ? `<p class="page-subtitle">${subtitle}</p>` : ''}</div>${actions ? `<div class="heading-actions">${actions}</div>` : ''}</div>`;
}
function searchField(id, placeholder, label, value = '') {
  return `<div class="search-field">${icon('search')}<label class="sr-only" for="${id}">${label}</label><input id="${id}" type="search" placeholder="${placeholder}" value="${escapeHTML(value)}" autocomplete="off"></div>`;
}
function emptyState(title, description, symbol = 'search') {
  return `<div class="empty-state"><span class="state-icon">${icon(symbol)}</span><h3>${title}</h3><p>${description}</p></div>`;
}
function studentResult(student) {
  return `<a class="student-result" href="#student/${student.id}">${avatar(student)}<div class="student-copy"><strong>${student.name}</strong><span>English ${student.group.toUpperCase()} <span aria-hidden="true">·</span> ${student.progress}% progress</span></div><span class="student-result-icon">${icon('chevron')}</span></a>`;
}
function renderProfile() {
  const profile = state.profile;
  return heading('Teacher Profile','Your teaching world, all in one place.',`<button class="button secondary" data-action="edit-profile">${icon('edit')}Edit profile</button>`,'YOUR WORKSPACE') +
    `<section class="panel profile-hero" aria-labelledby="teacher-name"><img class="profile-avatar" src="assets/images/image1.png" alt="Portrait of ${escapeHTML(profile.name)}" width="124" height="124"><div class="profile-copy"><div class="profile-name-row"><h2 id="teacher-name">${escapeHTML(profile.name)}</h2><span class="verified-label">${icon('check')}Verified teacher</span></div><p class="role-label">${escapeHTML(profile.role)}</p><p class="profile-bio">${escapeHTML(profile.bio)}</p><div class="profile-meta"><span>${icon('book')}English department</span><span>${icon('clock')}9 years of experience</span></div></div><div class="profile-decoration" aria-hidden="true"><span>✳</span><i></i></div></section>
    <section class="stats-grid" aria-label="Teaching statistics">${[
      ['classes','123','Total Students','93 in active classes','purple'],['book','3','Active Classes','A2, B1 & B2 levels','lime'],['gradebook','45','Assignments Created','Across all terms','purple'],['messages',String(state.conversations.reduce((n,c)=>n+c.unread,0)),'Unread Messages','Stay in the conversation','lime']
    ].map(([symbol,number,label,note,tone])=>`<a class="stat-card stat-${tone}" href="#${symbol==='book'?'classes':symbol==='gradebook'?'gradebook':symbol==='messages'?'messages':'classes'}"><span class="stat-icon">${icon(symbol)}</span><strong class="stat-number">${number}</strong><span class="stat-label">${label}</span><span class="stat-note">${note}</span></a>`).join('')}</section>
    <div class="profile-bottom"><section class="panel student-finder"><div class="section-heading"><div><h2>Find a student</h2><p>A quick look at their learning journey.</p></div><span class="section-icon">${icon('profile')}</span></div>${searchField('profile-search','Search by name or email…','Find a student')}<div id="profile-results">${students.slice(0,3).map(studentResult).join('')}</div><a class="text-button" href="#classes/b1/students">View class roster ${icon('chevron')}</a></section>
    <section class="panel today-panel"><div class="section-heading"><div><h2>Your next lessons</h2><p>A good week starts with a little planning.</p></div><span class="section-icon">${icon('schedule')}</span></div><div class="lesson-list">${[['10:00','11:30','English A2','Basic Grammar','a2','TUE, NOV 24'],['14:00','15:30','English B1','Intermediate Conversation','b1','WED, NOV 25'],['09:00','10:30','English B2','Advanced Writing','b2','FRI, NOV 27']].map(([start,end,name,topic,id,date])=>`<a href="#classes/${id}/schedule" class="lesson-item"><div class="lesson-time"><strong>${start}</strong><span>${end}</span></div><div class="lesson-line ${id}"></div><div class="lesson-detail"><span class="lesson-tag">${date}</span><strong>${name}</strong><span>${topic}</span></div></a>`).join('')}</div><a class="text-button" href="#schedule">Open weekly schedule ${icon('chevron')}</a></section></div>`;
}
function renderClasses() {
  return heading('My Classes','Three active groups · Fall term 2026',`<span class="term-pill">${icon('schedule')}Fall semester</span>`,'TEACH & INSPIRE') +
    `<section class="class-grid" aria-label="Active classes">${classes.map(group=>`<a class="class-card" href="#classes/${group.id}/schedule"><div class="class-cover ${group.id}"><span class="class-level">${group.level}</span><span class="class-symbol" aria-hidden="true">${group.id==='a2'?'Aa':group.id==='b1'?'“ ”':'✳'}</span><span class="class-cover-level">${group.id.toUpperCase()}</span></div><div class="class-card-body"><div class="class-meta"><h2>${group.name}</h2><span>${icon('profile')}${group.count} students</span></div><p class="class-topic-label">CURRENT TOPIC</p><h3 class="class-topic">${group.topic}</h3><div class="class-details"><div><span>Next lesson</span><strong>${group.next}</strong></div><div><span>Assignments</span><strong>${group.due} due</strong></div></div><div class="class-card-footer"><span>Open classroom</span>${icon('chevron')}</div></div></a>`).join('')}</section>
    <section class="class-note"><span>${icon('book')}</span><div><h2>Every class is a new possibility.</h2><p>Open a classroom to plan lessons, share materials, and follow your students’ progress.</p></div></section>`;
}
function classHeader(group, tab) {
  const tabs = [['schedule','Schedule'],['students','Students'],['materials','Materials'],['grades','Grades']];
  return `<a class="back-link" href="#classes">${icon('left')}All classes</a>` + heading(`${group.name} <span class="title-separator">/</span> ${tabs.find(t=>t[0]===tab)[1]}`,`${group.count} students · ${group.topic} · Fall term 2026`) +
    `<nav class="class-tabs" aria-label="Class sections">${tabs.map(([id,label])=>`<a class="tab ${tab===id?'active':''}" href="#classes/${group.id}/${id}" ${tab===id?'aria-current="page"':''}>${label}</a>`).join('')}</nav>`;
}
let weekOffset = 0;
function renderSchedule(group = null) {
  const start = new Date(Date.UTC(2026,10,23 + weekOffset*7));
  const end = new Date(start); end.setUTCDate(start.getUTCDate()+6);
  const dateLabel = date => date.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
  const days = Array.from({length:5},(_,index)=>{const d=new Date(start); d.setUTCDate(start.getUTCDate()+index);return d;});
  const events = group ? recurringLessons.filter(event=>event.id===group.id) : recurringLessons;
  return (group ? classHeader(group,'schedule') : heading('Teacher Weekly Schedule','Make room for meaningful learning.','','PLAN YOUR WEEK')) +
    `<section class="panel schedule-panel" aria-label="Weekly lesson calendar"><div class="schedule-toolbar"><div class="week-controls"><button class="icon-button" data-action="prev-week" aria-label="Previous week">${icon('left')}</button><h2>${dateLabel(start)} – ${dateLabel(end)}, ${end.getUTCFullYear()}</h2><button class="icon-button" data-action="next-week" aria-label="Next week">${icon('chevron')}</button></div><button class="button secondary small" data-action="reset-week">Reference week</button></div><div class="calendar-scroll"><div class="calendar-grid"><div class="calendar-corner">GMT+6</div>${days.map((date,index)=>`<div class="calendar-head ${index===2?'today':''}"><span>${date.toLocaleDateString('en-US',{weekday:'short',timeZone:'UTC'}).toUpperCase()}</span><strong>${date.getUTCDate()}</strong>${index===2?'<span class="calendar-day-label">LESSON DAY</span>':''}</div>`).join('')}${['09:00','11:00','13:00','15:00','17:00','19:00'].map((hour,row)=>`<div class="time-label">${hour}</div>${days.map((_,day)=>`<div class="day-cell ${day===2?'today':''}">${events.filter(event=>event.day===day&&event.row===row).map(event=>`<button class="event ${event.id}" data-action="lesson" data-title="${escapeHTML(event.title)}" data-time="${event.time}" data-tag="${event.tag}" data-group="${event.id}" data-date="${dateLabel(days[day])}, ${start.getUTCFullYear()}"><span class="event-time">${event.time}</span><strong class="event-title">${event.title}</strong><span>${event.tag}</span></button>`).join('')}</div>`).join('')}`).join('')}</div></div><div class="calendar-legend">${(group?[group]:classes).map(c=>`<span><i class="legend-dot ${c.id}"></i>${c.name}</span>`).join('')}<span class="calendar-note">Recurring weekly lessons</span></div></section>`;
}
function pagination(count, page) {
  const pages = Math.ceil(count/5);
  if (pages < 2) return `<div class="pagination"><span>${count} student${count===1?'':'s'}</span></div>`;
  return `<div class="pagination"><span>Showing ${(page-1)*5+1}–${Math.min(page*5,count)} of ${count} students</span><div><button class="page-button" data-page="${page-1}" ${page===1?'disabled':''} aria-label="Previous page">${icon('left')}</button>${Array.from({length:pages},(_,i)=>`<button class="page-button ${page===i+1?'active':''}" data-page="${i+1}" ${page===i+1?'aria-current="page"':''}>${i+1}</button>`).join('')}<button class="page-button" data-page="${page+1}" ${page===pages?'disabled':''} aria-label="Next page">${icon('chevron')}</button></div></div>`;
}
function renderStudents(group) {
  return classHeader(group,'students') + `<section class="panel table-panel"><div class="toolbar">${searchField('roster-search','Search by name or email…','Search class students')}<div class="filter-field"><label class="sr-only" for="roster-status">Student status</label><select id="roster-status"><option value="">All statuses</option><option>Active</option><option>Needs review</option></select></div></div><div id="roster-results"></div></section><p class="data-note">Demonstration roster · ${students.filter(s=>s.group===group.id).length} sample student records</p>`;
}
function updateRoster(group, page = 1) {
  const query = $('#roster-search').value.trim().toLowerCase();
  const status = $('#roster-status').value;
  const filtered = students.filter(s=>s.group===group.id&&(!status||s.status===status)&&`${s.name} ${s.email}`.toLowerCase().includes(query));
  $('#roster-results').innerHTML = !filtered.length ? emptyState('No students found','Try another name or change the status filter.') :
    `<div class="table-scroll"><table><caption class="sr-only">${group.name} student roster</caption><thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Enrollment Date</th><th scope="col">Progress</th><th scope="col">Status</th></tr></thead><tbody>${filtered.slice((page-1)*5,page*5).map(student=>`<tr><td><a class="name-cell" href="#student/${student.id}">${avatar(student)}<strong>${student.name}</strong></a></td><td>${student.email}</td><td>${student.date}</td><td><div class="progress-cell"><strong>${student.progress}%</strong><progress value="${student.progress}" max="100" aria-label="${student.name} learning progress">${student.progress}%</progress></div></td><td>${badge(student.status)}</td></tr>`).join('')}</tbody></table></div>${pagination(filtered.length,page)}`;
}
function renderMaterials(group) {
  const materials = [...seedMaterials,...state.materials.filter(m=>m.group===group.id)];
  return classHeader(group,'materials') + `<div class="materials-heading"><div><h2>Class materials <span class="count-label">${materials.length}</span></h2><p>Everything your students need for the next step.</p></div><button class="button primary" data-action="add-material" data-group="${group.id}">${icon('plus')}Add Material</button></div><section class="materials-grid" aria-label="Class materials">${materials.map(material=>`<article class="panel material-card"><div class="material-card-top"><span class="file-icon ${material.type.toLowerCase()}">${icon('file')}<b>${escapeHTML(material.type)}</b></span><span class="material-more" aria-hidden="true">···</span></div><h3 class="material-title">${escapeHTML(material.title)}</h3><p class="material-meta">Uploaded ${escapeHTML(material.date)}</p><p class="material-description">${escapeHTML(material.size)}</p><div class="material-footer"><span>Shared with class</span><a class="icon-button" href="${escapeHTML(material.url)}" target="_blank" rel="noopener noreferrer" aria-label="Open ${escapeHTML(material.title)}">${icon('download')}</a></div></article>`).join('')}</section>
    ${renderAIAssistant(group)}
    <section class="panel resource-panel" aria-labelledby="library-title"><div class="section-heading"><div><h2 id="library-title">Open Library</h2><p>Find books and inspiration for your next English lesson.</p></div><button class="button secondary small" data-action="refresh-resources">${icon('refresh')}Refresh</button></div><form id="library-form" class="library-search-form" novalidate>${searchField('library-search','Search books by topic or title…','Search Open Library',group.topic)}<button class="button secondary" type="submit">${icon('search')}Search books</button></form><p class="field-error" id="library-error" role="alert"></p><div id="resource-results" aria-live="polite"></div><div class="resource-toolbar"><p class="data-note" id="library-source">Book information from Open Library. Availability varies by title.</p><button class="text-button" type="button" data-action="demo-resources">View sample resources</button></div></section>`;
}
let resourceController;
async function loadResources(useDemo = false) {
  resourceController?.abort();
  const controller = new AbortController();
  resourceController = controller;
  const target = $('#resource-results');
  if (!target) return;
  const query = $('#library-search').value.trim();
  $('#library-error').textContent = '';
  if (!useDemo && (query.length < 2 || query.length > 150)) {
    $('#library-error').textContent = 'Enter a book title or topic between 2 and 150 characters.';
    $('#library-search').setAttribute('aria-invalid','true');
    $('#library-search').focus();
    target.innerHTML=emptyState('Search for a book','Enter a title or topic to explore Open Library.','book');
    return;
  }
  $('#library-search').removeAttribute('aria-invalid');
  const url = new URL(OPEN_LIBRARY_API);
  url.search = new URLSearchParams({q:query,limit:'6',fields:'key,title,author_name,first_publish_year'});
  $('#library-source').textContent = useDemo ? 'Sample resources from your local teaching library.' : 'Book information from Open Library. Availability varies by title.';
  target.innerHTML = '<div class="api-state loading" role="status"><span class="spinner" aria-hidden="true"></span><p>Finding a little inspiration…</p></div>';
  const timeout = setTimeout(()=>controller.abort(),15000);
  try {
    const response = await fetch(useDemo ? DEMO_RESOURCES_URL : url,{signal:controller.signal,headers:{Accept:'application/json'}});
    if (!response.ok) throw new Error(`Request failed (${response.status})`);
    const json = await response.json();
    const resources = useDemo ? json : Array.isArray(json.docs) ? json.docs.map(book=>{
      const work = String(book.key || '').replace(/^\/works\//,'');
      return {title:book.title,type:book.first_publish_year ? `Book · ${book.first_publish_year}` : 'Book',description:Array.isArray(book.author_name) ? book.author_name.join(', ') : 'Author not listed',url:/^OL\d+W$/.test(work) ? `https://openlibrary.org/works/${work}` : ''};
    }) : null;
    if (!Array.isArray(resources)) throw new Error('The library response has an unexpected format.');
    if (!target.isConnected || resourceController !== controller) return;
    if (!resources.length) { target.innerHTML=emptyState('No resources yet','The library is empty. Please try again later.','book'); return; }
    target.innerHTML = `<p class="resource-success" role="status">${icon('check')}${resources.length} resources ready to explore</p><div class="resource-grid">${resources.slice(0,6).map(resource=>`<article class="resource-card"><span class="resource-type">${escapeHTML(resource.type||'Teaching resource')}</span><h3>${escapeHTML(resource.title||'Untitled resource')}</h3><p>${escapeHTML(resource.description||'Explore this resource for your next lesson.')}</p>${safeURL(resource.url)?`<a class="text-button" href="${escapeHTML(resource.url)}" target="_blank" rel="noopener noreferrer">Explore resource ${icon('external')}</a>`:''}</article>`).join('')}</div>`;
  } catch (error) {
    if (!target.isConnected || resourceController !== controller) return;
    target.innerHTML = `<div class="api-state error" role="alert"><span class="state-icon">${icon('alert')}</span><h3>We couldn’t load the resource library</h3><p>${location.protocol==='file:'?'Start the local server to load resources. See README for instructions.':error.name==='AbortError'?'The request took too long. Please try again.':'Check your connection and try again.'}</p><button class="button secondary small" data-action="refresh-resources">Try again</button></div>`;
  } finally { clearTimeout(timeout); }
}

// Drafts live only in this page session. No student records are sent to AI providers.
const aiDrafts = new Map();
let aiRequest;
let aiHealthController;
let aiProviderName = 'AI';
function updateAIProvider(provider) {
  const names = {openai:'OpenAI',gemini:'Gemini'};
  if (!Object.hasOwn(names,provider)) return;
  aiProviderName = names[provider];
  const badge = $('#ai-provider');
  if (badge) badge.textContent = `Powered by ${aiProviderName}`;
}
async function loadAIHealth() {
  aiHealthController?.abort();
  const controller = new AbortController();
  aiHealthController = controller;
  const target = $('#ai-provider');
  const timeout = setTimeout(()=>controller.abort(),4000);
  try {
    const response = await fetch(AI_HEALTH_URL,{headers:{Accept:'application/json'},signal:controller.signal});
    if (!response.ok) return;
    const health = await response.json();
    if (target?.isConnected && aiHealthController === controller) updateAIProvider(health.provider);
  } catch { /* The generation form reports connection errors when submitted. */ }
  finally {clearTimeout(timeout);}
}
function aiDraft(group) {
  if (!aiDrafts.has(group.id)) aiDrafts.set(group.id,{prompt:'',type:'assignments',level:group.id.toUpperCase(),language:'English',status:'idle',text:'',message:''});
  return aiDrafts.get(group.id);
}
function aiOutputHTML(draft) {
  if (draft.status === 'loading') return '<div class="ai-state ai-loading" role="status"><span class="spinner" aria-hidden="true"></span><h3>A little inspiration is on its way</h3><p>Creating your classroom material. This may take a moment.</p></div>';
  if (draft.status === 'error') return `<div class="ai-state ai-error" role="alert"><span class="state-icon">${icon('alert')}</span><h3>We couldn’t create your material</h3><p>${escapeHTML(draft.message)}</p><button type="button" class="button secondary small" data-action="ai-retry">Try again</button></div>`;
  if (draft.status === 'empty') return `<div class="ai-state ai-empty" role="status"><span class="state-icon">${icon('book')}</span><h3>No material was returned</h3><p>Try a more specific topic, or ask for fewer questions.</p><button type="button" class="button secondary small" data-action="ai-retry">Try again</button></div>`;
  if (draft.status === 'success') return `<p class="ai-success-label" role="status">${icon('check')}Your teaching material is ready</p><pre class="ai-generated-text" id="ai-result-text" tabindex="0" aria-label="Generated teaching material">${escapeHTML(draft.text)}</pre><p class="ai-result-meta">AI-generated draft · Review the content and answer key before sharing.</p>`;
  return `<div class="ai-state ai-idle"><span class="state-icon">${icon('spark')}</span><h3>From an idea to a great lesson</h3><p>Choose what you need, tell us your topic, and make it your own.</p></div>`;
}
function renderAIAssistant(group) {
  const draft = aiDraft(group);
  return `<section class="panel ai-assistant" aria-labelledby="ai-title"><div class="ai-heading"><div class="ai-heading-copy"><span class="ai-brand-icon">${icon('spark')}</span><div><h2 id="ai-title">AI Teaching Assistant</h2><p>A little help with your next big teaching idea.</p></div></div><span class="ai-provider-badge" id="ai-provider">Powered by ${aiProviderName}</span></div><div class="ai-layout"><form id="ai-form" class="ai-form" data-group="${group.id}" novalidate><fieldset class="ai-fields"><legend class="sr-only">Teaching material request</legend><div class="form-field"><label for="ai-prompt">What would you like to teach?</label><textarea id="ai-prompt" rows="5" minlength="10" maxlength="2000" required placeholder="e.g. Create five activities to practise the present perfect with real-life situations." aria-describedby="ai-prompt-hint ai-prompt-error">${escapeHTML(draft.prompt)}</textarea><div class="ai-prompt-meta"><span id="ai-prompt-hint">Topic or request · 10–2,000 characters</span><span id="ai-character-count">${draft.prompt.length}/2000</span></div><p class="field-error" id="ai-prompt-error" role="alert"></p></div><div class="ai-options"><div class="form-field"><label for="ai-type">Create</label><select id="ai-type">${[['assignments','Assignments'],['quiz','Quiz / test'],['lesson-plan','Lesson plan']].map(([value,label])=>`<option value="${value}" ${draft.type===value?'selected':''}>${label}</option>`).join('')}</select></div><div class="form-field"><label for="ai-level">English level</label><select id="ai-level">${['A2','B1','B2'].map(level=>`<option ${draft.level===level?'selected':''}>${level}</option>`).join('')}</select></div><div class="form-field"><label for="ai-language">Output language</label><select id="ai-language">${['English','Русский'].map(language=>`<option ${draft.language===language?'selected':''}>${language}</option>`).join('')}</select></div></div></fieldset><div class="ai-example-label">Need a starting point?</div><div class="ai-examples"><button type="button" data-action="ai-example" data-example="Create five activities about travel and holidays, with clear student instructions and suggested answers.">Travel activities</button><button type="button" data-action="ai-example" data-example="Create a ten-question quiz on the present perfect and past simple, with an answer key and short explanations.">Grammar quiz</button><button type="button" data-action="ai-example" data-example="Plan a 45-minute lesson on describing people, including a warm-up, vocabulary practice, pair work and an exit ticket.">45-minute lesson</button></div><div class="ai-form-actions"><button class="button primary" id="ai-generate" type="submit">${icon('spark')}Generate material</button><button class="button secondary" type="button" data-action="ai-cancel" hidden>Cancel</button><button class="button secondary" type="button" data-action="ai-clear">Clear</button></div><p class="ai-form-note">Describe the lesson, without students’ names or personal details.</p></form><div class="ai-output-panel"><div class="ai-output-heading"><h3>Your teaching material</h3><div class="ai-output-actions"><button type="button" id="ai-copy" class="icon-button" data-action="ai-copy" aria-label="Copy generated material" ${draft.status==='success'?'':'hidden'}>${icon('copy')}</button><button type="button" id="ai-download" class="icon-button" data-action="ai-download" aria-label="Download generated material as text" ${draft.status==='success'?'':'hidden'}>${icon('download')}</button></div></div><div id="ai-output" aria-live="polite" aria-atomic="false">${aiOutputHTML(draft)}</div></div></div></section>`;
}
function syncAIDraft() {
  if (!$('#ai-form')) return null;
  const draft = aiDraft(currentRoute.group);
  draft.prompt = $('#ai-prompt').value;
  draft.type = $('#ai-type').value;
  draft.level = $('#ai-level').value;
  draft.language = $('#ai-language').value;
  return draft;
}
function updateAIOutput(draft) {
  if (!$('#ai-output')) return;
  $('#ai-output').innerHTML = aiOutputHTML(draft);
  $('#ai-output').setAttribute('aria-busy',String(draft.status==='loading'));
  $('#ai-copy').hidden = $('#ai-download').hidden = draft.status !== 'success';
}
function setAIBusy(busy) {
  if (!$('#ai-form')) return;
  $('.ai-fields').disabled = busy;
  $('#ai-generate').disabled = busy;
  $('#ai-generate').innerHTML = busy ? '<span class="spinner" aria-hidden="true"></span>Creating…' : `${icon('spark')}Generate material`;
  $('[data-action="ai-cancel"]').hidden = !busy;
  $('[data-action="ai-clear"]').disabled = busy;
  $$('.ai-examples button').forEach(button=>{button.disabled=busy;});
}
function cancelAIRequest(showNotice = false) {
  if (!aiRequest) return;
  aiRequest.controller.abort();
  aiRequest.draft.status = aiRequest.draft.text ? 'success' : 'idle';
  const draft = aiRequest.draft;
  aiRequest = null;
  setAIBusy(false);
  updateAIOutput(draft);
  if (showNotice) toast('Generation cancelled. Your request is still here.');
}
async function generateTeachingMaterial() {
  if (aiRequest) return;
  const draft = syncAIDraft();
  const prompt = draft.prompt.trim();
  if (!fieldError('ai-prompt',prompt.length<10||prompt.length>2000?'Write a topic or request between 10 and 2,000 characters.':'')) {$('#ai-prompt').focus();return;}
  const controller = new AbortController();
  const request = {controller,draft};
  aiRequest = request;
  draft.status = 'loading';
  updateAIOutput(draft);
  setAIBusy(true);
  const timeout = setTimeout(()=>controller.abort(),60000);
  try {
    const response = await fetch(AI_API_URL,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({prompt,type:draft.type,level:draft.level,language:draft.language}),signal:controller.signal});
    const json = await response.json().catch(()=>{throw new Error('The AI server returned an unreadable response. Please try again.');});
    if (!response.ok) throw new Error(typeof json.error?.message==='string' ? json.error.message : 'The AI service is unavailable. Please try again.');
    if (typeof json.text !== 'string') throw new Error('The AI server returned an unexpected response. Please try again.');
    if (aiRequest !== request) return;
    updateAIProvider(json.provider);
    draft.text = json.text.trim();
    draft.status = draft.text ? 'success' : 'empty';
    draft.message = '';
    updateAIOutput(draft);
  } catch (error) {
    if (aiRequest !== request) return;
    draft.status = 'error';
    draft.message = error.name==='AbortError' ? 'The request took too long. Try a shorter request.' : error instanceof TypeError ? 'The AI server could not be reached. Please check that both servers are running.' : error.message;
    updateAIOutput(draft);
  } finally {
    clearTimeout(timeout);
    if (aiRequest === request) {aiRequest=null;setAIBusy(false);}
  }
}
async function copyAIMaterial() {
  const text = aiDraft(currentRoute.group).text;
  try {await navigator.clipboard.writeText(text);toast('Teaching material copied.');}
  catch {const result=$('#ai-result-text');if(!result)return;result.focus();const range=document.createRange();range.selectNodeContents(result);const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);toast('Text selected. Copy it using the browser menu.');}
}
function downloadAIMaterial() {
  const draft=aiDraft(currentRoute.group);
  const url=URL.createObjectURL(new Blob([draft.text],{type:'text/plain;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download=`EduSpace-${draft.type}-${draft.level}.txt`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function renderGrades(group) {
  const members = students.filter(student=>student.group===group.id);
  return classHeader(group,'grades') + `<form id="grades-form" class="panel table-panel" novalidate><div class="toolbar"><div><h2>Every effort counts</h2><p>Update scores from 0 to 100. Leave ungraded assessments empty.</p></div><span class="term-pill">Fall 2026</span></div><div class="table-scroll"><table class="grades-table"><caption class="sr-only">Editable ${group.name} gradebook</caption><thead><tr><th scope="col">Student</th>${['Assign. 1','Assign. 2','Quiz 1','Midterm','Final'].map(label=>`<th scope="col">${label}</th>`).join('')}<th scope="col">Overall</th><th scope="col">Status</th></tr></thead><tbody>${members.map(student=>`<tr><td><a class="name-cell" href="#student/${student.id}">${avatar(student)}<strong>${student.name}</strong></a></td>${scoresFor(student).map((score,index)=>`<td><label class="sr-only" for="grade-${student.id}-${index}">${student.name}, ${['Assignment 1','Assignment 2','Quiz 1','Midterm','Final'][index]}</label><input class="grade-input" id="grade-${student.id}-${index}" data-student="${student.id}" data-index="${index}" type="number" min="0" max="100" step="1" value="${score===null?'':score}" placeholder="—"></td>`).join('')}<td><strong class="overall-score">${overall(student)===null?'—':`${overall(student)}%`}</strong></td><td>${badge(overall(student)===null?'Not graded':overall(student)>=70?'Passed':'At Risk')}</td></tr>`).join('')}</tbody></table></div><div class="grade-actions"><p class="form-error" id="grades-error" role="alert"></p><span class="unsaved-note" id="grade-note">All changes saved</span><button type="reset" class="button secondary">Reset</button><button type="submit" class="button primary">${icon('check')}Save Changes</button></div></form>`;
}
function renderStudent(student) {
  const extra = state.extraGrades[student.id] || [];
  return `<a class="back-link" href="#classes/${student.group}/students">${icon('left')}Back to students</a>` + heading('Student Profile','A closer look at their learning journey.',`<button class="button primary" data-action="add-grade" data-student="${student.id}">${icon('plus')}Add Grade</button>`) +
    `<section class="panel student-summary">${avatar(student,true)}<div class="student-summary-copy"><h2>${student.name}</h2><p>${icon('mail')}${student.email}</p><span>Enrolled ${student.date} · English ${student.group.toUpperCase()}</span></div>${badge(student.status)}</section><section class="stats-grid student-stats" aria-label="Student statistics">${[['book',student.progress+'%','Overall Progress'],['schedule',student.attendance+'%','Attendance'],['profile','Good','Behavior']].map(([symbol,number,label])=>`<div class="panel stat-card"><span class="stat-icon">${icon(symbol)}</span><strong class="stat-number">${number}</strong><span class="stat-label">${label}</span></div>`).join('')}</section><div class="detail-grid"><section class="panel table-panel"><div class="section-heading"><h2>Recent grades</h2><a class="text-button" href="#classes/${student.group}/grades">Gradebook ${icon('chevron')}</a></div><div class="table-scroll"><table><caption class="sr-only">Recent assessments</caption><thead><tr><th scope="col">Assessment</th><th scope="col">Score</th><th scope="col">Date</th></tr></thead><tbody>${[...extra.map(g=>[g.title,g.score,g.date]),[classes.find(group=>group.id===student.group).topic,scoresFor(student)[0],'Nov 20, 2026'],['Quiz 1',scoresFor(student)[2],'Nov 14, 2026']].map(([title,score,date])=>`<tr><td>${escapeHTML(title)}</td><td><strong>${score===null?'—':`${score} / 100`}</strong></td><td>${escapeHTML(date)}</td></tr>`).join('')}</tbody></table></div></section><section class="panel"><div class="section-heading"><h2>Recent activity</h2><span class="section-icon">${icon('clock')}</span></div><div class="activity-list">${[['gradebook','Submitted Grammar Workshop','Nov 23, 09:42'],['messages','Sent a message about Lesson 6','Nov 22, 16:18'],['book','Viewed Listening Practice Transcript','Nov 22, 12:05']].map(([symbol,title,date])=>`<div class="activity-item"><span class="activity-icon">${icon(symbol)}</span><div><strong>${title}</strong><span>${date}</span></div></div>`).join('')}</div><a class="button secondary small" href="#messages/${student.id}">${icon('messages')}Message student</a></section></div>`;
}
function renderGradebook() {
  return heading('Gradebook Overview','Small steps. Measurable progress.','','FOLLOW THEIR PROGRESS') + `<section class="panel table-panel"><div class="toolbar"><div class="filter-field"><label class="sr-only" for="gradebook-group">Filter by group</label><select id="gradebook-group"><option value="">All groups</option>${classes.map(c=>`<option value="${c.id}">${c.name}</option>`).join('')}</select></div>${searchField('gradebook-search','Search students…','Search gradebook')}</div><div id="gradebook-results"></div></section>`;
}
function updateGradebook(page = 1) {
  const group = $('#gradebook-group').value;
  const query = $('#gradebook-search').value.trim().toLowerCase();
  const filtered = students.filter(s=>(!group||s.group===group)&&s.name.toLowerCase().includes(query));
  $('#gradebook-results').innerHTML = !filtered.length ? emptyState('No grades found','Try another student name or group.') : `<div class="table-scroll"><table><caption class="sr-only">Assessment overview</caption><thead><tr><th scope="col">Student Name</th><th scope="col">Group</th><th scope="col">Assignment</th><th scope="col">Score</th><th scope="col">Status</th></tr></thead><tbody>${filtered.slice((page-1)*5,page*5).map(student=>{const score=scoresFor(student)[0]; return `<tr><td><a class="name-cell" href="#student/${student.id}">${avatar(student)}<strong>${student.name}</strong></a></td><td><a class="group-label ${student.group}" href="#classes/${student.group}/grades">English ${student.group.toUpperCase()}</a></td><td>${classes.find(c=>c.id===student.group).topic}${student.group==='a2'?' Quiz':''}</td><td><strong>${score===null?'—':score+' / 100'}</strong></td><td>${badge(score===null?'Not graded':score>=70?'Passed':score>=60?'Review':'At Risk')}</td></tr>`;}).join('')}</tbody></table></div>${pagination(filtered.length,page)}`;
}
function conversationItems(selectedId, query='') {
  return state.conversations.filter(c=>students.find(s=>s.id===c.id).name.toLowerCase().includes(query.toLowerCase())).map(conversation=>{
    const student=students.find(s=>s.id===conversation.id), last=conversation.messages.at(-1);
    return `<a class="conversation-item ${selectedId===student.id?'selected':''}" href="#messages/${student.id}" ${selectedId===student.id?'aria-current="page"':''}>${avatar(student)}<div class="conversation-copy"><strong>${student.name}</strong><p>${escapeHTML(last?.text||'Start a conversation')}</p></div><div class="conversation-time"><span>${escapeHTML(last?.time||'')}</span>${conversation.unread?`<b class="unread-badge">${conversation.unread}</b>`:''}</div></a>`;
  }).join('') || emptyState('No conversations','Try another student name.');
}
function renderMessages(id) {
  const student = students.find(s=>s.id===id);
  let conversation = state.conversations.find(c=>c.id===id);
  if (student && !conversation) { conversation={id,unread:0,messages:[]};state.conversations.push(conversation); }
  if(conversation?.unread) { conversation.unread=0;persist(); }
  return heading('Messages','Good conversations make great learning.','','STAY CONNECTED') + `<section class="panel inbox-grid" aria-label="Messages"><div class="conversation-list"><div class="inbox-heading"><h2>Inbox <span class="count-label">${state.conversations.length}</span></h2>${searchField('conversation-search','Search conversations…','Search conversations')}</div><div id="conversation-items">${conversationItems(id)}</div></div><div class="chat-panel">${student?`<div class="chat-header">${avatar(student)}<div><h2>${student.name}</h2><span>English ${student.group.toUpperCase()} · Student</span></div><a class="icon-button" href="#student/${student.id}" aria-label="Open ${student.name} profile">${icon('profile')}</a></div><div class="chat-messages" id="chat-messages"><span class="chat-day">CONVERSATION</span>${conversation.messages.length?conversation.messages.map(message=>`<div class="message ${message.sent?'sent':'received'}"><p>${escapeHTML(message.text)}</p><span class="message-time">${escapeHTML(message.time)}${message.sent?' · Sent':''}</span></div>`).join(''):emptyState('Say hello','Start the conversation with a message.','messages')}</div><form class="chat-form" id="chat-form" novalidate><div class="message-field"><label class="sr-only" for="message-input">Message to ${student.name}</label><textarea id="message-input" rows="1" maxlength="2000" placeholder="Write a message…" aria-describedby="message-error"></textarea><span class="field-error" id="message-error" role="alert"></span></div><button class="button primary" type="submit">${icon('send')}Send</button></form>`:`<div class="chat-empty">${emptyState('Select a conversation','Choose a message from the inbox to start reading.','messages')}<span class="chat-empty-note">A little connection goes a long way.</span></div>`}</div></section>`;
}
let currentRoute;
function render() {
  closeModal(false);
  cancelAIRequest();
  aiHealthController?.abort();
  resourceController?.abort();
  const [page='profile',param,tab] = location.hash.slice(1).split('/');
  const group = classes.find(c=>c.id===param);
  const student = students.find(s=>s.id===Number(param));
  const main = $('#main-content');
  currentRoute={page,group,tab:group?tab:undefined,id:Number(param)};
  let title='Teacher Profile', content;
  if(page==='classes'&&group) {const validTab=['schedule','students','materials','grades'].includes(tab)?tab:'schedule'; currentRoute.tab=validTab; title=`${group.name} / ${validTab[0].toUpperCase()+validTab.slice(1)}`;content=({schedule:()=>renderSchedule(group),students:()=>renderStudents(group),materials:()=>renderMaterials(group),grades:()=>renderGrades(group)})[validTab]();}
  else if(page==='classes') {title='My Classes';content=renderClasses();}
  else if(page==='schedule') {title='Teacher Weekly Schedule';content=renderSchedule();}
  else if(page==='gradebook') {title='Gradebook Overview';content=renderGradebook();}
  else if(page==='student'&&student) {title=`Student Profile / ${student.name}`;content=renderStudent(student);}
  else if(page==='messages') {title=student?`Chat with ${student.name}`:'Messages';content=renderMessages(student?.id);}
  else {currentRoute.page='profile';content=renderProfile();}
  main.innerHTML=content;
  $('#breadcrumb-title').textContent=title;
  $('#sidebar-teacher').textContent=state.profile.name;
  $('.top-avatar img').alt=state.profile.name;
  document.title=`${title} · EduSpace`;
  renderNav();
  setNavigation(false);
  if(currentRoute.tab==='students') updateRoster(group);
  if(page==='gradebook') updateGradebook();
  if(currentRoute.tab==='materials') {loadResources();loadAIHealth();}
  if(page==='messages'&&student) $('#chat-messages').scrollTop=$('#chat-messages').scrollHeight;
}
function renderNav() {
  const active=currentRoute.page==='student'?'classes':currentRoute.page;
  const unread=state.conversations.reduce((sum,c)=>sum+c.unread,0);
  $('.notification-dot').hidden=unread===0;
  $('#notification-button').setAttribute('aria-label',`Open messages, ${unread} unread`);
  $('#main-nav').innerHTML=[['profile','Profile'],['classes','Classes'],['schedule','Schedule'],['gradebook','Gradebook'],['messages','Messages']].map(([id,label])=>`<a class="nav-link ${active===id?'active':''}" href="#${id}" ${active===id?'aria-current="page"':''}>${icon(id)}<span class="nav-label">${label}</span>${id==='messages'&&unread?`<span class="nav-count">${unread}</span>`:''}</a>`).join('');
}
let lastFocused;
function closeModal(restore = true) {
  $('#modal-root').innerHTML='';
  document.body.classList.remove('modal-open');
  if(restore&&lastFocused?.isConnected) lastFocused.focus();
}
function openModal(title, content, submitLabel='Save', formId='modal-form') {
  lastFocused=document.activeElement;
  $('#modal-root').innerHTML=`<div class="modal-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-header"><h2 id="modal-title">${title}</h2><button class="icon-button" data-action="close-modal" aria-label="Close dialog">${icon('close')}</button></div><form id="${formId}" novalidate>${content}<p class="form-error" id="modal-error" role="alert"></p><div class="modal-actions"><button class="button secondary" type="button" data-action="close-modal">Cancel</button><button class="button primary" type="submit">${submitLabel}</button></div></form></section></div>`;
  document.body.classList.add('modal-open');
  setTimeout(()=>$('.modal input, .modal textarea, .modal button').focus(),0);
}
function field(id,label,value='',type='text',placeholder='') {
  return `<div class="form-field"><label for="${id}">${label}</label><input id="${id}" type="${type}" value="${escapeHTML(value)}" placeholder="${placeholder}" aria-describedby="${id}-error" required><span class="field-error" id="${id}-error"></span></div>`;
}
function fieldError(id,message) {
  $(`#${id}-error`).textContent=message;
  $(`#${id}`).setAttribute('aria-invalid',message?'true':'false');
  return !message;
}
function setNavigation(open) {
  document.body.classList.toggle('nav-open',open);
  $('#menu-toggle').setAttribute('aria-expanded',String(open));
  $('#nav-scrim').hidden=!open;
}
$('#menu-toggle').innerHTML=icon('menu');
$('#notification-button').innerHTML=icon('bell')+'<span class="notification-dot"></span>';
$('#menu-toggle').addEventListener('click',()=>setNavigation(!document.body.classList.contains('nav-open')));
$('#nav-scrim').addEventListener('click',()=>setNavigation(false));
$('#notification-button').addEventListener('click',()=>{location.hash='messages';});
$('.skip-link').addEventListener('click',event=>{event.preventDefault();$('#main-content').focus();});
window.addEventListener('hashchange',()=>{render();$('#main-content').focus({preventScroll:true});window.scrollTo(0,0);});
document.addEventListener('click',event=>{
  const action=event.target.closest('[data-action]');
  const pageButton=event.target.closest('[data-page]');
  if(pageButton) { const page=Number(pageButton.dataset.page);currentRoute.page==='gradebook'?updateGradebook(page):updateRoster(currentRoute.group,page); }
  if(!action) return;
  const type=action.dataset.action;
  if(type==='close-modal') closeModal();
  if(type==='edit-profile') openModal('Edit teacher profile',`${field('profile-name','Full name',state.profile.name)}${field('profile-role','Teaching role',state.profile.role)}<div class="form-field"><label for="profile-bio">About you</label><textarea id="profile-bio" rows="4" maxlength="500" aria-describedby="profile-bio-error" required>${escapeHTML(state.profile.bio)}</textarea><span class="field-error" id="profile-bio-error"></span></div>`,'Save profile','profile-form');
  if(type==='add-material') openModal('Share a class material',`<p class="modal-description">Add a link your students can open. Your original file stays where you uploaded it.</p>${field('material-title','Material title','','text','e.g. Lesson 7 — Speaking practice')}${field('material-url','File or resource URL','','url','https://…')}<div class="form-field"><label for="material-type">File type</label><select id="material-type"><option>PDF</option><option>DOCX</option><option>MP3</option><option>LINK</option></select></div><input type="hidden" id="material-group" value="${action.dataset.group}">`,'Add material','material-form');
  if(type==='add-grade') openModal('Add a recent grade',`${field('assessment-title','Assessment name','','text','e.g. Speaking assessment')}${field('assessment-score','Score (0–100)','','number','0–100')}<p class="modal-description">This adds a recent assessment to the student’s profile. Use the class gradebook to edit term scores.</p><input type="hidden" id="assessment-student" value="${action.dataset.student}">`,'Save grade','assessment-form');
  if(type==='refresh-resources') loadResources();
  if(type==='demo-resources') loadResources(true);
  if(type==='ai-retry') generateTeachingMaterial();
  if(type==='ai-cancel') cancelAIRequest(true);
  if(type==='ai-copy') copyAIMaterial();
  if(type==='ai-download') downloadAIMaterial();
  if(type==='ai-example') {$('#ai-prompt').value=action.dataset.example;if(action.textContent==='Grammar quiz') $('#ai-type').value='quiz';if(action.textContent==='45-minute lesson') $('#ai-type').value='lesson-plan';$('#ai-prompt').dispatchEvent(new Event('input',{bubbles:true}));$('#ai-prompt').focus();}
  if(type==='ai-clear') {const draft=aiDraft(currentRoute.group);draft.prompt='';draft.text='';draft.status='idle';draft.message='';$('#ai-prompt').value='';$('#ai-character-count').textContent='0/2000';fieldError('ai-prompt','');updateAIOutput(draft);$('#ai-prompt').focus();}
  if(['prev-week','next-week','reset-week'].includes(type)) {weekOffset=type==='reset-week'?0:weekOffset+(type==='next-week'?1:-1);render();}
  if(type==='lesson') {
    openModal(action.dataset.title,`<div class="lesson-modal"><p>${icon('schedule')}${escapeHTML(action.dataset.date)}</p><p>${icon('clock')}${action.dataset.time}</p><p>${icon('book')}${escapeHTML(action.dataset.tag)}</p><a class="button primary" href="#classes/${action.dataset.group}/materials">View class materials</a></div>`);
    $('.modal-actions').remove();
  }
});
document.addEventListener('input',event=>{
  const id=event.target.id;
  if(id==='ai-prompt') {syncAIDraft();$('#ai-character-count').textContent=`${event.target.value.length}/2000`;fieldError('ai-prompt','');}
  if(id==='profile-search') {const query=event.target.value.trim().toLowerCase();const found=students.filter(s=>`${s.name} ${s.email}`.toLowerCase().includes(query));$('#profile-results').innerHTML=found.length?found.slice(0,4).map(studentResult).join(''):emptyState('No students found','Try a different name or email.');}
  if(id==='roster-search') updateRoster(currentRoute.group);
  if(id==='gradebook-search') updateGradebook();
  if(id==='conversation-search') $('#conversation-items').innerHTML=conversationItems(currentRoute.id,event.target.value.trim());
  if(event.target.classList.contains('grade-input')) {$('#grade-note').textContent='Unsaved changes';$('#grades-error').textContent='';}
});
document.addEventListener('change',event=>{
  if(['ai-type','ai-level','ai-language'].includes(event.target.id)) syncAIDraft();
  if(event.target.id==='roster-status') updateRoster(currentRoute.group);
  if(event.target.id==='gradebook-group') updateGradebook();
});
document.addEventListener('reset',event=>{
  if(event.target.id==='grades-form') {$('#grades-error').textContent='';$('#grade-note').textContent='All changes saved';$$('.grade-input').forEach(input=>input.removeAttribute('aria-invalid'));toast('Unsaved changes reset.');}
});
document.addEventListener('submit',event=>{
  event.preventDefault();
  const id=event.target.id;
  if(id==='ai-form') {generateTeachingMaterial();return;}
  if(id==='library-form') {loadResources();return;}
  if(id==='profile-form') {
    const name=$('#profile-name').value.trim(),role=$('#profile-role').value.trim(),bio=$('#profile-bio').value.trim();
    const checks=[fieldError('profile-name',name.length<2||name.length>80?'Enter a name between 2 and 80 characters.':''),fieldError('profile-role',role.length<3||role.length>100?'Enter a role between 3 and 100 characters.':''),fieldError('profile-bio',bio.length<10||bio.length>500?'Write a short introduction (10–500 characters).':'')];
    if(checks.includes(false)) {$('[aria-invalid="true"]').focus();return;}
    state.profile={name,role,bio};persist();closeModal();render();toast('Your profile has been updated.');
  }
  if(id==='material-form') {
    const title=$('#material-title').value.trim(),url=$('#material-url').value.trim();
    const checks=[fieldError('material-title',title.length<3||title.length>120?'Enter a title between 3 and 120 characters.':''),fieldError('material-url',!/^https?:\/\//i.test(url)||!safeURL(url)?'Enter a valid URL beginning with https:// or http://.':'')];
    if(checks.includes(false)) {$('[aria-invalid="true"]').focus();return;}
    state.materials.push({id:Date.now(),title,url,type:$('#material-type').value,group:$('#material-group').value,date:new Date().toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}),size:'Linked resource'});
    persist();closeModal();render();toast('Material shared with your class.');
  }
  if(id==='assessment-form') {
    const title=$('#assessment-title').value.trim(),raw=$('#assessment-score').value.trim(),score=Number(raw),studentId=Number($('#assessment-student').value);
    const checks=[fieldError('assessment-title',title.length<3||title.length>100?'Enter an assessment name (3–100 characters).':''),fieldError('assessment-score',raw===''||!Number.isInteger(score)||score<0||score>100?'Enter a whole-number score from 0 to 100.':'')];
    if(checks.includes(false)) {$('[aria-invalid="true"]').focus();return;}
    state.extraGrades[studentId]??=[];
    state.extraGrades[studentId].unshift({title,score,date:new Date().toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})});
    persist();closeModal();render();toast('The assessment has been added.');
  }
  if(id==='grades-form') {
    const inputs=$$('.grade-input');
    let invalid;
    inputs.forEach(input=>{const raw=input.value.trim(),value=Number(raw);const valid=!input.validity.badInput&&(raw===''||Number.isInteger(value)&&value>=0&&value<=100);input.setAttribute('aria-invalid',String(!valid));if(!valid&&!invalid) invalid=input;});
    if(invalid) {$('#grades-error').textContent='Use whole numbers from 0 to 100, or leave a score empty.';invalid.focus();return;}
    inputs.forEach(input=>{const student=students.find(s=>s.id===Number(input.dataset.student));state.grades[student.id]??=[...scoresFor(student)];state.grades[student.id][Number(input.dataset.index)]=input.value.trim()===''?null:Number(input.value);});
    persist();render();toast('Grades saved successfully.');
  }
  if(id==='chat-form') {
    const input=$('#message-input'),text=input.value.trim();
    if(!text||text.length>2000) {$('#message-error').textContent='Write a message between 1 and 2,000 characters.';input.setAttribute('aria-invalid','true');input.focus();return;}
    const conversation=state.conversations.find(c=>c.id===currentRoute.id);
    conversation.messages.push({text,time:new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}),sent:true});persist();render();$('#message-input').focus();toast('Message saved in this demo conversation.');
  }
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape') {closeModal();setNavigation(false);}
  const modal=$('.modal');
  if(event.key==='Tab'&&modal) {
    const elements=$$('button,a[href],input:not([type="hidden"]),select,textarea',modal).filter(el=>!el.disabled);
    const first=elements[0],last=elements.at(-1);
    if(event.shiftKey&&document.activeElement===first) {event.preventDefault();last.focus();}
    else if(!event.shiftKey&&document.activeElement===last) {event.preventDefault();first.focus();}
  }
});
$('#modal-root').addEventListener('click',event=>{if(event.target.classList.contains('modal-backdrop')) closeModal();});
render();
if(!storageAvailable) toast('Browser storage is unavailable. Changes will last for this session.');
