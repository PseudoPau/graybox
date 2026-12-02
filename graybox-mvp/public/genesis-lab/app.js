// The parameter bench is an explicit WIP surface, never the default experience.
const workbench=new URLSearchParams(location.search).get('workbench')==='1';
document.body.className=workbench?'workbench':'play';
await import(workbench?'./workbench.js':'./play.js');
