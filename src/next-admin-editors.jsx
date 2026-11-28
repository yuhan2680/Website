export function PostEditor({categories}) {
  return (
  <section className="editor-area" aria-label="文章编辑器">
    <div id="editorEmpty" className="editor-empty"><h2>选择文章，或开始写一篇。</h2></div>
    <form id="postEditor" hidden>
      <header className="editor-heading"><div><span id="editingState" className="state-tag">草稿</span><span id="saveState" className="subtle">尚未保存</span></div><a id="publishedLink" href="/blog" target="_blank" rel="noopener" hidden>查看文章 ↗</a></header>
      <fieldset id="articleFields">
        <label htmlFor="postTitle">标题</label><input id="postTitle" name="title" type="text" maxLength="120" required placeholder="文章标题" />
        <div className="meta-fields"><div><label htmlFor="postSlug">文章地址</label><div className="slug-field"><span>/posts/</span><input id="postSlug" name="slug" maxLength="64" pattern="[a-z0-9]([a-z0-9_]|-){0,63}" required /></div></div><div><label htmlFor="postCategory">分类</label><input id="postCategory" name="category" list="categoryOptions" maxLength="40" required placeholder="选择或输入分类" /><datalist id="categoryOptions">{categories.map(({category}) => <option key={category} value={category} />)}</datalist></div></div>
        <p id="slugHint" className="field-hint">地址使用小写英文字母、数字、短横线或下划线。发布后保持固定。</p>
        <label htmlFor="postExcerpt">摘要</label><textarea id="postExcerpt" name="excerpt" maxLength="300" rows="2" placeholder="文章列表中显示的简介"></textarea>
        <div className="editor-tabs" role="tablist" aria-label="正文视图"><button type="button" id="writeTab" role="tab" aria-selected="true" aria-controls="writePanel">编辑</button><button type="button" id="previewTab" role="tab" aria-selected="false" aria-controls="previewPanel">预览</button><span className="subtle">Markdown</span></div>
        <div id="writePanel" role="tabpanel" aria-labelledby="writeTab">
          <div className="format-tools" aria-label="插入 Markdown"><button type="button" data-format="heading">标题</button><button type="button" data-format="bold">粗体</button><button type="button" data-format="list">列表</button><button type="button" data-format="link">链接</button><button type="button" id="uploadImages">上传图片</button><button type="button" data-format="image">图片链接</button><button type="button" data-format="code">代码</button></div>
          <input id="imageFiles" type="file" accept=".jpg,.jpeg,.png,.svg,image/jpeg,image/png,image/svg+xml" multiple hidden />
          <p id="imageHint" className="field-hint">可拖入图片或粘贴截图。JPG / PNG 最大 8 MB，SVG 最大 1 MB；一次最多 10 张。上传后的图片可通过链接访问。</p>
          <p id="imageUploadStatus" className="upload-status" role="status" aria-live="polite" hidden></p>
          <label className="sr-only" htmlFor="postMarkdown">正文</label><textarea id="postMarkdown" name="markdown" required maxLength="100000" spellCheck="false" aria-describedby="imageHint" placeholder="在这里写正文…"></textarea>
        </div>
        <div id="previewPanel" role="tabpanel" aria-labelledby="previewTab" hidden><div id="markdownPreview" className="article-content"></div></div>
      </fieldset>
      <footer className="editor-actions"><span id="wordCount" className="subtle"></span><div><button type="button" id="trashPost" className="danger" hidden>移到回收站</button><button type="button" id="unpublishPost" hidden>撤回为草稿</button><button type="button" id="restorePost" hidden>恢复为草稿</button><button type="submit" id="savePost" className="primary">保存草稿</button><button type="button" id="publishPost" className="primary">发布</button></div></footer>
    </form>
  </section>
  );
}

export function FriendEditor() {
  return (
  <section className="editor-area" aria-label="友链编辑器">
    <div id="friendEmpty" className="editor-empty"><h2>选择友链，或添加一个网站。</h2></div>
    <form id="friendEditor" hidden>
      <header className="editor-heading"><div><span id="friendState" className="state-tag"></span><span id="friendSaveState" className="subtle"></span></div></header>
      <fieldset id="friendFields">
        <label htmlFor="friendName">网站名称</label><input id="friendName" name="name" maxLength="80" required placeholder="网站名称" />
        <label htmlFor="friendUrl">网站地址</label><input id="friendUrl" name="url" type="url" maxLength="2048" required placeholder="https://example.com" spellCheck="false" />
        <label htmlFor="friendAvatar">头像地址</label>
        <div className="friend-avatar-controls">
          <img id="avatarPreview" src="/assets/images/avatar-logo.jpg" width="56" height="56" alt="头像预览" referrerPolicy="no-referrer" />
          <input id="friendAvatar" name="avatar" maxLength="2048" placeholder="图片网址，也可以直接上传" spellCheck="false" aria-describedby="avatarHint" />
          <button type="button" id="uploadAvatar">上传头像</button>
        </div>
        <input id="avatarFile" type="file" accept=".jpg,.jpeg,.png,.svg,image/jpeg,image/png,image/svg+xml" hidden />
        <p id="avatarHint" className="field-hint">头像可留空。JPG / PNG 最大 8 MB，SVG 最大 1 MB；上传后的图片可通过链接访问。</p>
        <p id="avatarStatus" className="upload-status" role="status" aria-live="polite" hidden></p>
        <label htmlFor="friendDescription">简介</label><textarea id="friendDescription" name="description" maxLength="300" rows="3" placeholder="网站简介"></textarea>
        <label htmlFor="friendOrder">排序</label><input id="friendOrder" className="order-input" name="sort_order" type="number" min="0" max="9999" step="1" required aria-describedby="orderHint" />
        <p id="orderHint" className="field-hint">数字越小越靠前，相同数字按添加时间排列。</p>
      </fieldset>
      <footer className="editor-actions"><span className="subtle">保存后更新友情链接页面。</span><div>
        <button type="button" id="trashFriend" className="danger" hidden>移到回收站</button>
        <button type="button" id="restoreFriend" hidden>恢复显示</button>
        <button type="submit" id="saveFriend" className="primary">保存友链</button>
      </div></footer>
    </form>
  </section>
  );
}

export function ConfirmationDialog() {
  return (
    <dialog id="confirmDialog" aria-labelledby="confirmMessage"><form method="dialog"><p id="confirmMessage"></p><div className="confirm-actions"><button value="cancel" autoFocus>取消</button><button value="confirm" className="primary">确定</button></div></form></dialog>
  );
}
