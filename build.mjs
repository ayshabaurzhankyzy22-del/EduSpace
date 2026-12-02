/*
Student Names: Diana Zhaksylyk, Aisha Baurzhankyzy
Student IDs: 240116004, 240116054
Course: PED 379 — Web Programming
Section: 03p
Assignment: Midterm 2 Project
*/
import { cp, mkdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const dist = join(root,'dist');
for (const file of ['index.html','styles.css','app.js','assets/data/resources.json']) await readFile(join(root,file));
await mkdir(dist,{recursive:true});
for (const file of ['index.html','styles.css','app.js','assets']) await cp(join(root,file),join(dist,file),{recursive:true});
console.log('EduSpace built to dist/');
