export function ProfileEditor({profile}) {
  return (
  <main className="profile-editor">
    <h1>个人资料</h1>
    <form id="profileEditor" data-ssr="true" data-version={profile?.version} autoComplete="off">
      <fieldset id="profileFields" disabled>
        <section aria-labelledby="cardHeading">
          <header><h2 id="cardHeading">首页个人卡片</h2><a href="/" target="_blank" rel="noopener">查看首页 ↗</a></header>
          <label htmlFor="profileName">显示名称</label>
          <input id="profileName" name="name" maxLength="80" required defaultValue={profile?.name ?? ''} />
          <label htmlFor="profileBio">简介</label>
          <textarea id="profileBio" name="bio" maxLength="300" rows="2" defaultValue={profile?.bio ?? ''} />
          <label htmlFor="profileAvatar">头像地址</label>
          <div className="profile-image-field">
            <input id="profileAvatar" name="avatar" maxLength="2048" required spellCheck="false" defaultValue={profile?.avatar ?? ''} />
            <button type="button" data-upload="avatar" aria-label="上传首页头像">上传头像</button>
          </div>
          <label htmlFor="profileTags">标签（每行一个）</label>
          <textarea id="profileTags" name="tags" rows="3" defaultValue={profile?.tags.join('\n') ?? ''} />
        </section>
        <section aria-labelledby="learningHeading">
          <header><h2 id="learningHeading">首页学习卡片</h2></header>
          <label htmlFor="learningTitle">卡片标题</label>
          <input id="learningTitle" name="learningTitle" maxLength="80" required defaultValue={profile?.learningTitle ?? ''} />
          <label htmlFor="learningItems">学习内容（每行一项）</label>
          <textarea id="learningItems" name="learning" rows="3" defaultValue={profile?.learning.join('\n') ?? ''} />
        </section>
        <section aria-labelledby="aboutHeading">
          <header><h2 id="aboutHeading">关于我</h2><a href="/about" target="_blank" rel="noopener">查看关于我 ↗</a></header>
          <label htmlFor="aboutTitle">页面标题</label>
          <input id="aboutTitle" name="aboutTitle" maxLength="100" required defaultValue={profile?.aboutTitle ?? ''} />
          <label htmlFor="aboutAvatar">头像地址</label>
          <div className="profile-image-field">
            <input id="aboutAvatar" name="aboutAvatar" maxLength="2048" required spellCheck="false" defaultValue={profile?.aboutAvatar ?? ''} />
            <button type="button" data-upload="aboutAvatar" aria-label="上传关于我头像">上传头像</button>
          </div>
          <label htmlFor="aboutMarkdown">正文（Markdown）</label>
          <textarea id="aboutMarkdown" name="aboutMarkdown" maxLength="20000" required rows="15" defaultValue={profile?.aboutMarkdown ?? ''} />
        </section>
        <input id="avatarFile" type="file" accept=".jpg,.jpeg,.png,.svg,image/jpeg,image/png,image/svg+xml" hidden />
        <input id="aboutAvatarFile" type="file" accept=".jpg,.jpeg,.png,.svg,image/jpeg,image/png,image/svg+xml" hidden />
      </fieldset>
      <footer>
        <p id="profileStatus" role="status" aria-live="polite">{profile ? '' : '个人资料读取失败，请重试。'}</p>
        <button id="reloadProfile" type="button" hidden={Boolean(profile)}>重新读取资料</button>
        <button id="saveProfile" type="submit" className="primary" disabled>保存资料</button>
      </footer>
    </form>
  </main>
  );
}
