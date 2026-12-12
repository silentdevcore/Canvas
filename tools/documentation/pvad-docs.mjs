#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { auditImpact, reportMaintenance } from './maintenance-impact.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
const [mode,...args]=process.argv.slice(2);
try {
  if (mode==='audit') {
    if (args.length && (args.length!==2 || args[0]!=='--base')) throw new Error('Usage: pvad-docs.mjs audit [--base <ref>]');
    const result=auditImpact({base:args[1]??'develop'});
    console.log(JSON.stringify(result,null,2));
    if (result.unmapped.length) process.exitCode=1;
  } else if (mode==='report') {
    if(args.length)throw new Error('report accepts no mutation options');
    console.log(JSON.stringify(reportMaintenance(),null,2));
  } else if(mode==='check') {
    if(args.length)throw new Error('check accepts no generation options');
    const checks=[
      ['tools/documentation/build-element-facts.mjs','--check'],
      ['tools/documentation/inventory-current.mjs','--check'],
      ['tools/documentation/allocate-content.mjs','--check'],
      ['tools/documentation/generate-handbook-imports.mjs','--check'],
      ['tools/documentation/build-designer-search.mjs','--check'],
      ['tools/documentation/check-foundation.mjs'],
      ['tools/documentation/check-publication.mjs'],
      ['tools/documentation/run-demo-examples.mjs'],
      ['--test',...['tools/documentation','websites/PVAD.Documentation/tests','websites/PVAD.Demo/tests'].flatMap(directory=>readdirSync(new URL(directory+'/',new URL('../../',import.meta.url))).filter(name=>/\.test\.(mjs|js)$/.test(name)).sort().map(name=>directory+'/'+name))],
    ];
    let failed=false;
    for (const command of checks) {
      const result=spawnSync(process.execPath,command,{cwd:root,encoding:'utf8',timeout:120000,maxBuffer:16*1024*1024});
      const passed=!result.error && result.status===0;
      console.log(`${passed?'PASS':'FAIL'} node ${command[0]}${command[0]==='--test'?' (documentation tests)':''}`);
      if(!passed){failed=true;process.stderr.write(result.stdout??'');process.stderr.write(result.stderr??'');if(result.error)console.error(result.error.message);}
      else if(command[0]==='--test') console.log(result.stdout.split('\n').filter(line=>/^# (tests|pass|fail|skipped) /.test(line)).join('\n'));
    }
    if(failed)process.exitCode=1;
  } else throw new Error('Usage: pvad-docs.mjs audit [--base <ref>] | check | report');
} catch(error){console.error(error.message);process.exitCode=1;}
