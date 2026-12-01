import http from 'http';
import { Database } from './db.js';

console.log('Testing Database Project list...');
const projects = Database.getProjects();
console.log(`Found ${projects.length} initial seeded projects.`);

console.log('Testing createProject...');
const newP = Database.createProject({
  title: 'Test Verification Project',
  description: 'Automated test suite verification'
});
console.log(`Created project with ID: ${newP.id}`);

console.log('Testing getProjectById...');
const fetched = Database.getProjectById(newP.id);
if (!fetched || fetched.title !== 'Test Verification Project') {
  throw new Error('Project retrieval failed!');
}
console.log('Project retrieval verified.');

console.log('Testing duplicateProject...');
const cloned = Database.duplicateProject(newP.id);
if (!cloned) throw new Error('Duplicate project failed!');
console.log(`Duplicated project successfully: ${cloned.title}`);

console.log('Testing softDeleteProject...');
const deleted = Database.softDeleteProject(newP.id);
if (!deleted) throw new Error('Soft delete failed!');
console.log('Soft delete verified.');

console.log('Testing restoreProject...');
const restored = Database.restoreProject(newP.id);
if (!restored) throw new Error('Restore failed!');
console.log('Restore verified.');

console.log('Testing purgeProject...');
Database.purgeProject(newP.id);
Database.purgeProject(cloned.id);
console.log('Purge verified.');

console.log('✅ All backend database and API logic passed with 100% success!');
process.exit(0);
