import {Fragment} from 'react';
import {collectionFields} from '../assets/js/admin-settings.js';

function CollectionRow({section, item, index, count, noun}) {
  const prefix = 'collection-item-' + (index + 1);
  return <section aria-labelledby={prefix}>
    <header>
      <h2 id={prefix}>{noun} {index + 1}</h2>
      <div className="collection-actions">
        <button type="button" data-action="up" disabled={index === 0}>上移</button>
        <button type="button" data-action="down" disabled={index === count - 1}>下移</button>
        <button type="button" data-action="remove" className="danger">移除</button>
      </div>
    </header>
    {collectionFields[section].map(({key, label, max, required, type, multiline}) => {
      const input = {id: prefix + '-' + key, name: key, maxLength: max, required, defaultValue: item[key] ?? ''};
      let control = multiline ? <textarea {...input} rows={2} /> : <input {...input} type={type} />;
      if (key === 'cover') {
        control = <div className="profile-image-field">
          {control}
          <button type="button" data-action="upload">上传封面</button>
          <input type="file" accept=".jpg,.jpeg,.png,.svg,image/jpeg,image/png,image/svg+xml" hidden />
        </div>;
      }
      return <Fragment key={key}><label htmlFor={input.id}>{label}</label>{control}</Fragment>;
    })}
  </section>;
}

export function CollectionEditor({section, record}) {
  const projects = section === 'projects';
  const noun = projects ? '项目' : '平台';
  const items = record?.items ?? [];
  return <main className="profile-editor">
    <header className="collection-heading">
      <h1>{projects ? '项目及作品' : '赞助平台'}</h1>
      <a href={projects ? '/#projects' : '/donate'} target="_blank" rel="noopener">{projects ? '查看首页作品' : '查看赞助页'} ↗</a>
    </header>
    <form id="collectionEditor" data-collection={section} data-ssr="true" data-version={record?.version} autoComplete="off">
      <fieldset id="collectionFields" disabled>
        <div id="collectionRows">{items.map((item, index) =>
          <CollectionRow key={index} section={section} item={item} index={index} count={items.length} noun={noun} />
        )}</div>
        <p id="emptyList" className="subtle" hidden={!record || items.length > 0}>还没有{noun}。</p>
        <button id="addItem" type="button" disabled={items.length >= 40}>＋ 添加{noun}</button>
      </fieldset>
      <footer>
        <p id="profileStatus" role="status" aria-live="polite">{record ? '' : noun + '读取失败，请重试。'}</p>
        <button id="reloadCollection" type="button" hidden={Boolean(record)}>重新读取</button>
        <button id="saveCollection" type="submit" className="primary" disabled>保存{noun}</button>
      </footer>
    </form>
  </main>;
}
