import test from 'node:test';
import assert from 'node:assert/strict';
import {localDatabase} from '../scripts/local-d1.js';
import {savePost} from '../server/posts.js';
import {friendDatabase,saveFriendlink} from '../server/friendlinks.js';

const post = {slug:'new-post',title:'Title',excerpt:'',category:'test',markdown:'Body',status:'draft'};
const friend = {name:'Example',url:'https://example.invalid',avatar:'',description:'Description',sort_order:10,status:'active'};

test('status history starts on admin saves and records only committed transitions',async t=>{
  const {sqlite,binding} = localDatabase();
  t.after(()=>sqlite.close());
  await friendDatabase({blog_comments:binding});
  assert.equal(sqlite.prepare("SELECT name FROM sqlite_schema WHERE name='content_status_history'").get(),undefined);

  let [article,link] = await Promise.all([savePost(binding,post),saveFriendlink(binding,friend)]);
  article = await savePost(binding,{...article,title:'Edited title'},article.id);
  link = await saveFriendlink(binding,{...link,status:'trash'},link.id);
  await saveFriendlink(binding,{...link,status:'active'},link.id);
  const results = await Promise.allSettled(['trash','trash'].map(status=>savePost(binding,{...article,status},article.id)));
  const failures = results.filter(outcome=>outcome.status==='rejected');
  assert.equal(failures.length,1);
  assert.equal(failures[0].reason.status,409);
  const trashed = results.find(outcome=>outcome.status==='fulfilled').value;
  await savePost(binding,{...trashed,status:'draft'},article.id);

  const history=id=>sqlite.prepare('SELECT previous_status,new_status FROM content_status_history WHERE content_id=? ORDER BY event_id')
    .all(id).map(row=>[row.previous_status,row.new_status]);
  assert.deepEqual(history(article.id),[[null,'draft'],['draft','trash'],['trash','draft']]);
  assert.deepEqual(history(link.id),[[null,'active'],['active','trash'],['trash','active']]);
  assert.deepEqual(sqlite.prepare('SELECT DISTINCT content_type FROM content_status_history ORDER BY content_type').all().map(r=>r.content_type),['friendlink','post']);
  assert.match(sqlite.prepare('SELECT changed_at FROM content_status_history LIMIT 1').get().changed_at,/^\d{4}-\d{2}-\d{2}T.*Z$/);
  assert.deepEqual(sqlite.prepare('PRAGMA table_info(content_status_history)').all().map(row=>row.name),
    ['event_id','content_type','content_id','previous_status','new_status','changed_at']);

  sqlite.exec('BEGIN');
  sqlite.prepare('DELETE FROM friend_links WHERE id=?').run(link.id);
  assert.deepEqual(history(link.id).at(-1),['active',null]);
  sqlite.exec('ROLLBACK');
  assert.equal(history(link.id).length,3);
  assert.equal(sqlite.prepare('SELECT status FROM friend_links WHERE id=?').get(link.id).status,'active');
});
