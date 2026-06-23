const {
  App,
  Modal,
  Notice,
  Plugin,
  PluginSettingTab,
  Setting,
  requestUrl,
} = require('obsidian');

const DEFAULT_SETTINGS = {
  baseUrl: '',
  apiKey: '',
  authMode: 'x-api-key',
  language: 'zh',
  defaultStatus: 'DRAFT',
  defaultLocale: 'zh',
  autoInitPropertiesOnCreate: false,
  autoCategoryFromFolderOnCreate: false,
  updatePublishedAtOnSync: false,
  pullFolderMode: 'folder',
  pullFolder: 'PaperGrid',
  pullGroupByCategory: false,
  linkedPosts: {},
};

const POST_STATUSES = ['DRAFT', 'PUBLISHED', 'ARCHIVED'];
const AUTH_MODES = ['x-api-key', 'bearer'];
const PULL_FOLDER_MODES = ['folder', 'vault-root', 'current-folder', 'current-root'];
const STATUS_LABELS = {
  zh: {
    DRAFT: '草稿',
    PUBLISHED: '已发布',
    ARCHIVED: '已归档',
  },
  en: {
    DRAFT: 'Draft',
    PUBLISHED: 'Published',
    ARCHIVED: 'Archived',
  },
};

const UI_TEXT = {
  zh: {
    cmdCreate: '创建 PaperGrid 博客文章',
    cmdUpdate: '更新 PaperGrid 博客文章',
    cmdPublish: '同步当前笔记到 PaperGrid',
    cmdDelete: '删除关联的 PaperGrid 博客文章',
    cmdCopyId: '复制博客文章ID',
    cmdEditProperties: '编辑 PaperGrid 笔记属性',
    cmdInitProperties: '初始化 PaperGrid 笔记属性',
    cmdPullPublishedPosts: '拉取全部已发布文章',
    settingsTitle: 'PaperGrid 发布',
    baseUrlName: '博客地址',
    baseUrlDesc: '填写站点根地址，例如 http://localhost:6066',
    apiKeyName: 'API 密钥',
    apiKeyDesc: '在 PaperGrid 管理后台的“接口密钥”中生成',
    authModeName: '认证方式',
    authModeDesc: 'PaperGrid 同时支持 x-api-key 和 Authorization Bearer',
    defaultStatusName: '默认发布状态',
    defaultStatusDesc: '笔记属性里的状态会优先使用',
    autoInitPropertiesOnCreateName: '新建笔记时自动初始化属性',
    autoInitPropertiesOnCreateDesc: '开启后，新建 Markdown 笔记会自动补充 PaperGrid 常用属性',
    autoCategoryFromFolderOnCreateName: '新建笔记时使用文件夹作为分类',
    autoCategoryFromFolderOnCreateDesc: '开启后，自动初始化属性时会把父文件夹名写入分类；仓库根目录下的笔记不填写分类',
    updatePublishedAtOnSyncName: '同步时更新发布时间',
    updatePublishedAtOnSyncDesc: '开启后，同步命令会把文章状态设为已发布，并使用当前时间更新发布时间和笔记属性',
    defaultLocaleName: '默认语言',
    defaultLocaleDesc: '笔记属性里的语言会优先使用',
    pullFolderModeName: '拉取保存位置',
    pullFolderModeDesc: '选择拉取文章时新建笔记保存到哪里',
    pullFolderModeOptions: {
      folder: '指定目录',
      'vault-root': '仓库根目录',
      'current-folder': '当前笔记所在目录',
      'current-root': '当前笔记顶层目录',
    },
    pullFolderName: '拉取保存目录',
    pullFolderDesc: '当保存位置为“指定目录”时使用，留空时使用 PaperGrid',
    pullGroupByCategoryName: '按分类创建子目录',
    pullGroupByCategoryDesc: '开启后，拉取文章会按分类保存到子目录；没有分类时保存到“未分类”',
    helpTitle: '笔记属性',
    helpFields: [
      ['标题', 'title'],
      ['摘要', 'excerpt / description / summary'],
      ['封面URL', 'coverImage / cover / image'],
      ['状态', 'status'],
      ['语言', 'locale / lang'],
      ['分类', 'category / categoryId'],
      ['标签', 'tags / papergridTags / tagIds'],
      ['创建时间', 'createdAt / date'],
      ['发布时间', 'publishedAt'],
      ['是否加密', 'isProtected'],
      ['文章密码', 'password'],
      ['博客文章ID', 'papergridId'],
    ],
    permissionHint: '发布时间 publishedAt：留空时首次发布自动生成。API 密钥按需授予 POST_CREATE、POST_UPDATE、POST_DELETE、POST_READ 权限。',
    languageName: '界面语言',
    languageDesc: '影响设置页、命令面板名称和新写入的笔记属性',
    languageChanged: '界面语言已保存；命令面板名称如未立即变化，请重载插件',
    pullConfirmTitle: '拉取已发布文章',
    pullConfirmMessage: '将从 PaperGrid 拉取全部已发布文章。同一博客文章ID的本地笔记会被远端内容覆盖。',
    pullConfirmText: '开始拉取',
  },
  en: {
    cmdCreate: 'Create PaperGrid post',
    cmdUpdate: 'Update PaperGrid post',
    cmdPublish: 'Sync current note to PaperGrid',
    cmdDelete: 'Delete linked PaperGrid post',
    cmdCopyId: 'Copy blog post ID',
    cmdEditProperties: 'Edit PaperGrid note properties',
    cmdInitProperties: 'Initialize PaperGrid note properties',
    cmdPullPublishedPosts: 'Pull all published posts',
    settingsTitle: 'PaperGrid Publisher',
    baseUrlName: 'Blog URL',
    baseUrlDesc: 'Site root URL, for example http://localhost:6066',
    apiKeyName: 'API key',
    apiKeyDesc: 'Generate it in PaperGrid Admin -> API keys',
    authModeName: 'Auth mode',
    authModeDesc: 'PaperGrid supports both x-api-key and Authorization Bearer',
    defaultStatusName: 'Default publish status',
    defaultStatusDesc: 'Overridden by note property 状态 / status',
    autoInitPropertiesOnCreateName: 'Auto-initialize new notes',
    autoInitPropertiesOnCreateDesc: 'When enabled, new Markdown notes automatically get the common PaperGrid properties.',
    autoCategoryFromFolderOnCreateName: 'Use folder as category',
    autoCategoryFromFolderOnCreateDesc: 'When enabled, auto-initialized notes use their parent folder name as the category. Notes in the vault root leave category empty.',
    updatePublishedAtOnSyncName: 'Update published time on sync',
    updatePublishedAtOnSyncDesc: 'When enabled, Sync sets the post to Published and updates publishedAt with the current time.',
    defaultLocaleName: 'Default locale',
    defaultLocaleDesc: 'Overridden by note property 语言 / locale / lang',
    pullFolderModeName: 'Pull destination',
    pullFolderModeDesc: 'Choose where newly pulled notes are saved.',
    pullFolderModeOptions: {
      folder: 'Specific folder',
      'vault-root': 'Vault root',
      'current-folder': 'Current note folder',
      'current-root': 'Current note top folder',
    },
    pullFolderName: 'Pull folder',
    pullFolderDesc: 'Used when destination is Specific folder. Empty uses PaperGrid.',
    pullGroupByCategoryName: 'Group by category',
    pullGroupByCategoryDesc: 'When enabled, pulled posts are saved into category subfolders. Uncategorized posts use 未分类.',
    helpTitle: 'Note properties',
    helpFields: [
      ['标题', 'title'],
      ['摘要', 'excerpt / description / summary'],
      ['封面URL', 'coverImage / cover / image'],
      ['状态', 'status'],
      ['语言', 'locale / lang'],
      ['分类', 'category / categoryId'],
      ['标签', 'tags / papergridTags / tagIds'],
      ['创建时间', 'createdAt / date'],
      ['发布时间', 'publishedAt'],
      ['是否加密', 'isProtected'],
      ['文章密码', 'password'],
      ['博客文章ID', 'papergridId'],
    ],
    permissionHint: 'publishedAt: leave blank to auto-generate it on first publish. Grant API key permissions as needed: POST_CREATE, POST_UPDATE, POST_DELETE, POST_READ.',
    languageName: 'Interface language',
    languageDesc: 'Controls settings text, command names, and newly written note property keys.',
    languageChanged: 'Interface language saved. Reload the plugin if command palette names do not update immediately.',
    pullConfirmTitle: 'Pull published posts',
    pullConfirmMessage: 'This pulls all published PaperGrid posts. Local notes with the same blog post ID will be overwritten with remote content.',
    pullConfirmText: 'Pull posts',
  },
};

const FIELDS = {
  title: ['标题', 'title'],
  status: ['状态', 'status'],
  locale: ['语言', 'locale', 'lang'],
  excerpt: ['摘要', 'excerpt', 'description', 'summary'],
  coverImage: ['封面URL', 'coverImage', 'cover', 'image'],
  category: ['分类', 'category'],
  categoryId: ['分类ID', 'categoryId', 'papergridCategoryId'],
  tags: ['标签', 'tags', 'papergridTags', 'tagIds'],
  createdAt: ['创建时间', 'createdAt', 'date'],
  publishedAt: ['发布时间', 'publishedAt'],
  isProtected: ['是否加密', 'isProtected'],
  password: ['文章密码', 'password'],
  postId: ['博客文章ID', 'papergridId', 'papergrid_id'],
  postSlug: ['博客别名', 'papergridSlug'],
  postLinkStatus: ['博客状态', 'papergridStatus'],
  postPublishedAt: ['发布时间', 'publishedAt'],
};

module.exports = class PaperGridPublisherPlugin extends Plugin {
  async onload() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
    const text = getUiText(this.getEffectiveLanguage());

    this.addCommand({
      id: 'papergrid-create-post',
      name: text.cmdCreate,
      checkCallback: (checking) => this.withCurrentMarkdownFile(checking, (file) => this.createPost(file)),
    });

    this.addCommand({
      id: 'papergrid-update-post',
      name: text.cmdUpdate,
      checkCallback: (checking) => this.withCurrentMarkdownFile(checking, (file) => this.updatePost(file)),
    });

    this.addCommand({
      id: 'papergrid-publish-post',
      name: text.cmdPublish,
      checkCallback: (checking) => this.withCurrentMarkdownFile(checking, (file) => this.publishPost(file)),
    });

    this.addCommand({
      id: 'papergrid-delete-post',
      name: text.cmdDelete,
      checkCallback: (checking) => this.withCurrentMarkdownFile(checking, (file) => this.confirmDeletePost(file)),
    });

    this.addCommand({
      id: 'papergrid-copy-post-id',
      name: text.cmdCopyId,
      checkCallback: (checking) => this.withCurrentMarkdownFile(checking, (file) => this.copyPostId(file)),
    });

    this.addCommand({
      id: 'papergrid-edit-post-properties',
      name: text.cmdEditProperties,
      checkCallback: (checking) => this.withCurrentMarkdownFile(checking, (file) => this.editPostProperties(file)),
    });

    this.addCommand({
      id: 'papergrid-init-post-properties',
      name: text.cmdInitProperties,
      checkCallback: (checking) => this.withCurrentMarkdownFile(checking, (file) => this.initPostProperties(file)),
    });

    this.addCommand({
      id: 'papergrid-pull-published-posts',
      name: text.cmdPullPublishedPosts,
      callback: () => this.confirmPullPublishedPosts(),
    });

    this.registerEvent(this.app.vault.on('create', (file) => {
      this.handleFileCreate(file).catch((error) => {
        console.error(error);
      });
    }));

    this.addSettingTab(new PaperGridPublisherSettingTab(this.app, this));
  }

  onunload() {}

  async saveSettings() {
    await this.saveData(this.settings);
  }

  getLinkedPostId(file) {
    return normalizeString(this.settings.linkedPosts && this.settings.linkedPosts[file.path]);
  }

  async setLinkedPostId(file, postId) {
    this.settings.linkedPosts = Object.assign({}, this.settings.linkedPosts || {}, {
      [file.path]: postId,
    });
    await this.saveSettings();
  }

  async clearLinkedPostId(file) {
    const linkedPosts = Object.assign({}, this.settings.linkedPosts || {});
    delete linkedPosts[file.path];
    this.settings.linkedPosts = linkedPosts;
    await this.saveSettings();
  }

  withCurrentMarkdownFile(checking, callback) {
    const file = this.app.workspace.getActiveFile();
    if (!file || file.extension !== 'md') return false;
    if (!checking) {
      callback(file).catch((error) => {
        console.error(error);
        new Notice(errorMessage(error));
      });
    }
    return true;
  }

  ensureConfigured() {
    if (!this.settings.baseUrl.trim()) {
      throw new Error('请先在插件设置中填写 PaperGrid 地址');
    }
    if (!this.settings.apiKey.trim()) {
      throw new Error('请先在插件设置中填写接口密钥');
    }
  }

  async createPost(file) {
    this.ensureConfigured();
    const note = await readNote(this.app, file, this.settings, {}, this.getLinkedPostId(file));
    await this.resolveTaxonomies(note);
    const response = await this.request('POST', '/api/plugin/posts', note.payload);
    const post = assertPostResponse(response);
    await this.setLinkedPostId(file, post.id);
    await writePaperGridFrontmatter(this.app, file, post, this.getEffectiveLanguage());
    new Notice(`已创建 PaperGrid 文章：${post.title || post.id}`);
  }

  async updatePost(file) {
    this.ensureConfigured();
    const note = await readNote(this.app, file, this.settings, {}, this.getLinkedPostId(file));
    await this.resolveTaxonomies(note);
    const postId = note.postId;
    if (!postId) throw new Error('当前笔记没有博客文章ID，请先创建文章或在笔记属性中填写');

    let response;
    try {
      response = await this.request('PATCH', `/api/plugin/posts/${encodeURIComponent(postId)}`, note.payload);
    } catch (error) {
      if (isNotFoundError(error)) {
        throw new Error('远端文章不存在。请使用“同步当前笔记到 PaperGrid”重新创建，或清除笔记里的博客文章ID后再创建。');
      }
      throw error;
    }
    const post = assertPostResponse(response);
    await writePaperGridFrontmatter(this.app, file, post, this.getEffectiveLanguage());
    new Notice(`已更新 PaperGrid 文章：${post.title || post.id}`);
  }

  async publishPost(file) {
    this.ensureConfigured();
    const syncOverrides = this.settings.updatePublishedAtOnSync
      ? { status: 'PUBLISHED', publishedAt: new Date() }
      : {};
    const note = await readNote(this.app, file, this.settings, syncOverrides, this.getLinkedPostId(file));
    await this.resolveTaxonomies(note);
    const postId = note.postId;
    const method = postId ? 'PATCH' : 'POST';
    const path = postId ? `/api/plugin/posts/${encodeURIComponent(postId)}` : '/api/plugin/posts';

    let response;
    try {
      response = await this.request(method, path, note.payload);
    } catch (error) {
      if (postId && isNotFoundError(error)) {
        await this.clearLinkedPostId(file);
        await clearPaperGridFrontmatter(this.app, file);
        response = await this.request('POST', '/api/plugin/posts', note.payload);
        new Notice('原关联文章不存在，已重新创建一篇文章');
      } else {
        throw error;
      }
    }
    const post = assertPostResponse(response);
    await this.setLinkedPostId(file, post.id);
    await writePaperGridFrontmatter(this.app, file, post, this.getEffectiveLanguage(), {
      writeStatus: Boolean(this.settings.updatePublishedAtOnSync),
    });
    new Notice(`已同步 PaperGrid 文章：${post.title || post.id}`);
  }

  async confirmDeletePost(file) {
    this.ensureConfigured();
    const frontmatter = getFrontmatter(this.app, file);
    const postId = this.getLinkedPostId(file) || firstFrontmatterString(frontmatter, FIELDS.postId);
    if (!postId) throw new Error('当前笔记没有博客文章ID，无法删除远端文章');

    new ConfirmModal(this.app, {
      title: '删除 PaperGrid 文章',
      message: `确定删除远端文章 ${postId}？这不会删除当前 Obsidian 笔记。`,
      confirmText: '删除',
      onConfirm: async () => {
        await this.request('DELETE', `/api/plugin/posts/${encodeURIComponent(postId)}`);
        await this.clearLinkedPostId(file);
        await clearPaperGridFrontmatter(this.app, file);
        new Notice('已删除远端文章并清除本地关联');
      },
    }).open();
  }

  async copyPostId(file) {
    const frontmatter = getFrontmatter(this.app, file);
    const postId = this.getLinkedPostId(file) || firstFrontmatterString(frontmatter, FIELDS.postId);
    if (!postId) throw new Error('当前笔记没有博客文章ID');
    await navigator.clipboard.writeText(postId);
    new Notice('已复制 PaperGrid 文章 ID');
  }

  async editPostProperties(file) {
    new PaperGridPropertiesModal(this.app, file, this.getEffectiveLanguage(), this).open();
  }

  async handleFileCreate(file) {
    if (!this.settings.autoInitPropertiesOnCreate) return;
    if (!file || file.extension !== 'md') return;
    await this.initPostProperties(file, {
      categoryFromFolder: Boolean(this.settings.autoCategoryFromFolderOnCreate),
      silent: true,
    });
  }

  async initPostProperties(file, options = {}) {
    await this.app.fileManager.processFrontMatter(file, (frontmatter) => {
      const keys = getWritePropertyKeys(this.getEffectiveLanguage());
      if (!firstFrontmatterString(frontmatter, FIELDS.title)) frontmatter[keys.title] = file.basename;
      if (!firstExistingFrontmatterValue(frontmatter, FIELDS.excerpt)) frontmatter[keys.excerpt] = '';
      if (!firstExistingFrontmatterValue(frontmatter, FIELDS.coverImage)) frontmatter[keys.coverImage] = '';
      if (!firstFrontmatterString(frontmatter, FIELDS.status)) frontmatter[keys.status] = normalizeStatus(this.settings.defaultStatus);
      if (!firstFrontmatterString(frontmatter, FIELDS.locale)) frontmatter[keys.locale] = this.settings.defaultLocale || 'zh';
      if (!firstExistingFrontmatterValue(frontmatter, FIELDS.category)) {
        frontmatter[keys.category] = options.categoryFromFolder ? getFileParentFolderName(file) : '';
      }
      if (!firstExistingFrontmatterValue(frontmatter, FIELDS.tags)) frontmatter[keys.tags] = [];
      if (!firstFrontmatterString(frontmatter, FIELDS.createdAt)) frontmatter[keys.createdAt] = formatReadableDate(new Date());
      if (!firstExistingFrontmatterValue(frontmatter, FIELDS.publishedAt)) frontmatter[keys.publishedAt] = '';
      if (!firstExistingFrontmatterValue(frontmatter, FIELDS.isProtected)) frontmatter[keys.isProtected] = false;
      if (!firstExistingFrontmatterValue(frontmatter, FIELDS.password)) frontmatter[keys.password] = '';
    });
    if (!options.silent) new Notice('已初始化 PaperGrid 笔记属性');
  }

  confirmPullPublishedPosts() {
    const text = getUiText(this.getEffectiveLanguage());
    new ConfirmModal(this.app, {
      title: text.pullConfirmTitle,
      message: text.pullConfirmMessage,
      confirmText: text.pullConfirmText,
      onConfirm: async () => {
        try {
          await this.pullPublishedPosts();
        } catch (error) {
          console.error(error);
          new Notice(errorMessage(error));
        }
      },
    }).open();
  }

  async pullPublishedPosts() {
    this.ensureConfigured();
    const activeFile = this.app.workspace.getActiveFile();
    const posts = await this.fetchAllPublishedPosts();
    if (posts.length === 0) {
      new Notice('没有可拉取的已发布文章');
      return;
    }

    const existingByPostId = this.findMarkdownFilesByPostId();
    let created = 0;
    let updated = 0;

    for (const summary of posts) {
      const data = await this.request('GET', `/api/plugin/posts/${encodeURIComponent(summary.id)}`);
      const post = assertPostResponse(data);
      const existingFile = existingByPostId.get(post.id);
      const targetFolder = await this.ensurePullFolder(post, activeFile);
      const file = existingFile || await this.createPulledPostFile(targetFolder, post);
      await this.writePulledPostFile(file, post);
      await this.setLinkedPostId(file, post.id);
      existingByPostId.set(post.id, file);
      if (existingFile) {
        updated += 1;
      } else {
        created += 1;
      }
    }

    new Notice(`已拉取 ${posts.length} 篇已发布文章：新建 ${created}，更新 ${updated}`);
  }

  async fetchAllPublishedPosts() {
    const posts = [];
    let page = 1;
    const limit = 50;

    while (true) {
      const data = await this.request('GET', `/api/plugin/posts?status=PUBLISHED&page=${page}&limit=${limit}`);
      const pagePosts = Array.isArray(data.posts) ? data.posts : [];
      posts.push(...pagePosts);

      const pagination = data.pagination || {};
      const totalPages = Number(pagination.totalPages || 0);
      if (totalPages > 0 ? page >= totalPages : pagePosts.length < limit) break;
      page += 1;
    }

    return posts;
  }

  async ensurePullFolder(post, activeFile) {
    const baseFolder = this.getPullBaseFolder(activeFile);
    const folderPath = this.settings.pullGroupByCategory
      ? joinVaultPath(baseFolder, sanitizeFileName(post && post.category && post.category.name ? post.category.name : '未分类'))
      : baseFolder;
    const parts = folderPath.split('/').filter(Boolean);
    let current = '';
    for (const part of parts) {
      current = current ? `${current}/${part}` : part;
      const existing = this.app.vault.getAbstractFileByPath(current);
      if (!existing) await this.app.vault.createFolder(current);
    }
    return folderPath;
  }

  getPullBaseFolder(activeFile) {
    const mode = PULL_FOLDER_MODES.includes(this.settings.pullFolderMode)
      ? this.settings.pullFolderMode
      : DEFAULT_SETTINGS.pullFolderMode;

    if (mode === 'vault-root') return '';
    if (mode === 'current-folder') return getFileFolderPath(activeFile);
    if (mode === 'current-root') return getFileRootFolderPath(activeFile);
    return normalizeVaultFolder(this.settings.pullFolder) || DEFAULT_SETTINGS.pullFolder;
  }

  findMarkdownFilesByPostId() {
    const result = new Map();
    for (const file of this.app.vault.getMarkdownFiles()) {
      const frontmatter = getFrontmatter(this.app, file);
      const postId = firstFrontmatterString(frontmatter, FIELDS.postId);
      if (postId && !result.has(postId)) result.set(postId, file);
    }
    return result;
  }

  async createPulledPostFile(folderPath, post) {
    const baseName = sanitizeFileName(post.title || post.slug || post.id);
    let path = joinVaultPath(folderPath, `${baseName}.md`);
    let index = 2;
    while (this.app.vault.getAbstractFileByPath(path)) {
      path = joinVaultPath(folderPath, `${baseName}-${index}.md`);
      index += 1;
    }
    return await this.app.vault.create(path, buildPulledPostMarkdown(post, this.getEffectiveLanguage()));
  }

  async writePulledPostFile(file, post) {
    await this.app.vault.modify(file, buildPulledPostMarkdown(post, this.getEffectiveLanguage()));
  }

  async resolveTaxonomies(note) {
    if (note.categoryName && !note.payload.categoryId) {
      const category = await this.ensureCategory(note.categoryName);
      note.payload.categoryId = category.id;
    }

    if (note.tagNames && note.tagNames.length > 0) {
      const tags = [];
      for (const tagName of note.tagNames) {
        tags.push(await this.ensureTag(tagName));
      }
      note.payload.tags = tags.map((tag) => tag.id);
    }
  }

  async findCategoryByName(name) {
    const normalized = normalizeLookupKey(name);
    if (!normalized) return null;
    const categories = await this.fetchCategories();
    return categories.find((category) => (
      normalizeLookupKey(category.name) === normalized ||
      normalizeLookupKey(category.slug) === normalized ||
      normalizeLookupKey(category.id) === normalized
    )) || null;
  }

  async fetchCategories() {
    const data = await this.request('GET', '/api/plugin/categories');
    return Array.isArray(data.categories) ? data.categories : [];
  }

  async ensureCategory(name) {
    const existing = await this.findCategoryByName(name);
    if (existing) return existing;
    const data = await this.request('POST', '/api/plugin/categories', { name });
    if (!data.category || !data.category.id) throw new Error(`创建分类失败：${name}`);
    return data.category;
  }

  async fetchTags() {
    const data = await this.request('GET', '/api/plugin/tags');
    return Array.isArray(data.tags) ? data.tags : [];
  }

  async findTagByName(name) {
    const normalized = normalizeLookupKey(name);
    if (!normalized) return null;
    const tags = await this.fetchTags();
    return tags.find((tag) => (
      normalizeLookupKey(tag.name) === normalized ||
      normalizeLookupKey(tag.slug) === normalized ||
      normalizeLookupKey(tag.id) === normalized
    )) || null;
  }

  async ensureTag(name) {
    const existing = await this.findTagByName(name);
    if (existing) return existing;
    const data = await this.request('POST', '/api/plugin/tags', { name });
    if (!data.tag || !data.tag.id) throw new Error(`创建标签失败：${name}`);
    return data.tag;
  }

  async request(method, path, body) {
    const url = joinUrl(this.settings.baseUrl, path);
    const headers = {
      Accept: 'application/json',
    };

    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (this.settings.authMode === 'bearer') {
      headers.Authorization = `Bearer ${this.settings.apiKey.trim()}`;
    } else {
      headers['x-api-key'] = this.settings.apiKey.trim();
    }

    const response = await requestUrl({
      url,
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      throw: false,
    });

    const data = parseResponse(response);
    if (response.status < 200 || response.status >= 300) {
      const detail = data && data.error ? data.error : `HTTP ${response.status}`;
      throw new Error(`PaperGrid 请求失败：${detail}`);
    }
    return data;
  }

  getEffectiveLanguage() {
    return normalizeUiLanguage(this.settings.language);
  }
};

async function readNote(app, file, settings, overrides = {}, linkedPostId = '') {
  const raw = await app.vault.read(file);
  const frontmatter = getFrontmatter(app, file);
  const content = stripYamlFrontmatter(raw).trim();
  const title = firstString(firstFrontmatterString(frontmatter, FIELDS.title), file.basename);
  const status = normalizeStatus(overrides.status || firstFrontmatterString(frontmatter, FIELDS.status) || settings.defaultStatus);
  const locale = firstString(firstFrontmatterString(frontmatter, FIELDS.locale), settings.defaultLocale);
  const password = firstFrontmatterString(frontmatter, FIELDS.password);
  const protectedValue = firstExistingFrontmatterValue(frontmatter, FIELDS.isProtected);
  const hasProtectedField = protectedValue !== undefined;
  const hasNotePassword = Boolean(firstFrontmatterString(frontmatter, FIELDS.password));
  const isProtected = hasProtectedField
    ? toBoolean(protectedValue, false)
    : hasNotePassword;

  const payload = {
    title,
    content,
    status,
    locale,
  };

  const excerpt = optionalString(firstExistingFrontmatterValue(frontmatter, FIELDS.excerpt));
  if (excerpt !== undefined) payload.excerpt = excerpt;

  const coverImage = optionalString(firstExistingFrontmatterValue(frontmatter, FIELDS.coverImage));
  if (coverImage !== undefined) payload.coverImage = coverImage;

  const categoryId = optionalString(firstExistingFrontmatterValue(frontmatter, FIELDS.categoryId));
  if (categoryId !== undefined) payload.categoryId = categoryId;
  const categoryName = optionalString(firstExistingFrontmatterValue(frontmatter, FIELDS.category));

  const tagNames = normalizeTags(firstExistingFrontmatterValue(frontmatter, FIELDS.tags));

  const createdAt = normalizeDate(firstExistingFrontmatterValue(frontmatter, FIELDS.createdAt));
  if (createdAt !== undefined) payload.createdAt = createdAt;
  const publishedAtValue = overrides.publishedAt !== undefined
    ? overrides.publishedAt
    : firstExistingFrontmatterValue(frontmatter, FIELDS.publishedAt);
  const publishedAt = normalizeDate(publishedAtValue);
  if (publishedAt !== undefined) payload.publishedAt = publishedAt;

  if (isProtected) {
    payload.isProtected = true;
    if (password) payload.password = password;
  } else if (hasProtectedField) {
    payload.isProtected = false;
  }

  return {
    payload,
    categoryName,
    tagNames,
    postId: normalizeString(linkedPostId) || firstFrontmatterString(frontmatter, FIELDS.postId),
  };
}

function getFrontmatter(app, file) {
  const cache = app.metadataCache.getFileCache(file);
  return cache && cache.frontmatter ? cache.frontmatter : {};
}

async function writePaperGridFrontmatter(app, file, post, language, options = {}) {
  await app.fileManager.processFrontMatter(file, (frontmatter) => {
    const keys = getWritePropertyKeys(language);
    frontmatter[keys.postId] = post.id;
    if (options.writeStatus && post.status) {
      frontmatter[keys.status] = post.status;
      deleteAlternateKeys(frontmatter, FIELDS.status, keys.status);
    }
    if (post.publishedAt) {
      frontmatter[keys.publishedAt] = formatReadableDate(post.publishedAt);
    } else {
      delete frontmatter[keys.publishedAt];
    }
    deleteAlternateKeys(frontmatter, FIELDS.postId, keys.postId);
    deleteAlternateKeys(frontmatter, FIELDS.publishedAt, keys.publishedAt);
    deleteAlternateKeys(frontmatter, FIELDS.postSlug, '');
    deleteAlternateKeys(frontmatter, FIELDS.postLinkStatus, '');
    delete frontmatter['博客更新时间'];
    delete frontmatter['博客发布时间'];
    delete frontmatter.papergridUpdatedAt;
    delete frontmatter.papergridPublishedAt;
  });
}

async function clearPaperGridFrontmatter(app, file) {
  await app.fileManager.processFrontMatter(file, (frontmatter) => {
    delete frontmatter['博客文章ID'];
    delete frontmatter['博客别名'];
    delete frontmatter['博客状态'];
    delete frontmatter['博客更新时间'];
    delete frontmatter['博客发布时间'];
    delete frontmatter.papergridId;
    delete frontmatter.papergrid_id;
    delete frontmatter.papergridSlug;
    delete frontmatter.papergridStatus;
    delete frontmatter.papergridUpdatedAt;
    delete frontmatter.papergridPublishedAt;
  });
}

function stripYamlFrontmatter(raw) {
  if (!raw.startsWith('---')) return raw;
  const match = raw.match(/^---\s*\r?\n[\s\S]*?\r?\n---\s*(?:\r?\n)?/);
  return match ? raw.slice(match[0].length) : raw;
}

function assertPostResponse(data) {
  if (!data || !data.post || !data.post.id) {
    throw new Error('PaperGrid 响应缺少 post.id');
  }
  return data.post;
}

function parseResponse(response) {
  if (response.json && typeof response.json === 'object') return response.json;
  const text = response.text || '';
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch (_error) {
    return { text };
  }
}

function joinUrl(baseUrl, path) {
  return `${baseUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;
}

function firstString(...values) {
  for (const value of values) {
    const normalized = normalizeString(value);
    if (normalized) return normalized;
  }
  return '';
}

function firstExistingFrontmatterValue(frontmatter, keys) {
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(frontmatter, key)) {
      return frontmatter[key];
    }
  }
  return undefined;
}

function firstFrontmatterString(frontmatter, keys) {
  return normalizeString(firstExistingFrontmatterValue(frontmatter, keys));
}

function getWritePropertyKeys(language) {
  if (language !== 'zh') {
    return {
      excerpt: 'excerpt',
      coverImage: 'coverImage',
      title: 'title',
      status: 'status',
      locale: 'locale',
      category: 'category',
      tags: 'tags',
      createdAt: 'createdAt',
      publishedAt: 'publishedAt',
      isProtected: 'isProtected',
      password: 'password',
      postId: 'papergridId',
    };
  }

  return {
    excerpt: '摘要',
    coverImage: '封面URL',
    title: '标题',
    status: '状态',
    locale: '语言',
    category: '分类',
    tags: '标签',
    createdAt: '创建时间',
    publishedAt: '发布时间',
    isProtected: '是否加密',
    password: '文章密码',
    postId: '博客文章ID',
  };
}

function buildPulledPostMarkdown(post, language) {
  const keys = getWritePropertyKeys(language);
  const frontmatter = {};
  frontmatter[keys.title] = post.title || '';
  if (post.excerpt) frontmatter[keys.excerpt] = post.excerpt;
  if (post.coverImage) frontmatter[keys.coverImage] = post.coverImage;
  if (post.status) frontmatter[keys.status] = post.status;
  if (post.locale) frontmatter[keys.locale] = post.locale;
  if (post.category && post.category.name) frontmatter[keys.category] = post.category.name;

  const tags = Array.isArray(post.postTags)
    ? post.postTags.map((item) => item && item.tag && item.tag.name).filter(Boolean)
    : [];
  if (tags.length > 0) frontmatter[keys.tags] = tags;

  if (post.createdAt) frontmatter[keys.createdAt] = formatReadableDate(post.createdAt);
  if (post.publishedAt) frontmatter[keys.publishedAt] = formatReadableDate(post.publishedAt);
  frontmatter[keys.isProtected] = Boolean(post.isProtected);
  frontmatter[keys.password] = '';
  frontmatter[keys.postId] = post.id;

  const content = normalizeString(post.content);
  return `${serializeYamlFrontmatter(frontmatter)}\n${content}\n`;
}

function serializeYamlFrontmatter(frontmatter) {
  const lines = ['---'];
  for (const [key, value] of Object.entries(frontmatter)) {
    if (Array.isArray(value)) {
      lines.push(`${key}:`);
      for (const item of value) {
        lines.push(`  - ${yamlScalar(item)}`);
      }
    } else {
      lines.push(`${key}: ${yamlScalar(value)}`);
    }
  }
  lines.push('---');
  return lines.join('\n');
}

function yamlScalar(value) {
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'number') return String(value);
  if (value === null || value === undefined) return '""';
  const text = String(value);
  if (!text) return '""';
  return `"${text.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, '\\n')}"`;
}

function sanitizeFileName(value) {
  const fallback = 'untitled';
  const name = normalizeString(value)
    .replace(/[\\/:*?"<>|#^[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[. ]+$/g, '');
  return (name || fallback).slice(0, 120);
}

function normalizeVaultFolder(value) {
  return normalizeString(value)
    .replace(/\\/g, '/')
    .split('/')
    .map((part) => sanitizeFileName(part))
    .filter(Boolean)
    .join('/');
}

function joinVaultPath(...parts) {
  return parts
    .map((part) => normalizeString(part).replace(/\\/g, '/'))
    .flatMap((part) => part.split('/'))
    .filter(Boolean)
    .join('/');
}

function getFileFolderPath(file) {
  if (!file || !file.path) return '';
  const parts = file.path.split('/');
  parts.pop();
  return normalizeVaultFolder(parts.join('/'));
}

function getFileParentFolderName(file) {
  const folderPath = getFileFolderPath(file);
  const parts = folderPath.split('/').filter(Boolean);
  return parts.length > 0 ? parts[parts.length - 1] : '';
}

function getFileRootFolderPath(file) {
  if (!file || !file.path) return '';
  const parts = file.path.split('/').filter(Boolean);
  if (parts.length <= 1) return '';
  const firstPart = parts[0] || '';
  return normalizeVaultFolder(firstPart);
}

function deleteAlternateKeys(frontmatter, keys, keepKey) {
  for (const key of keys) {
    if (key !== keepKey) {
      delete frontmatter[key];
    }
  }
}

function optionalString(value) {
  if (value === null) return null;
  if (value === undefined) return undefined;
  const normalized = normalizeString(value);
  return normalized || undefined;
}

function normalizeString(value) {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return '';
}

function normalizeLookupKey(value) {
  return normalizeString(value).toLowerCase();
}

function normalizeStatus(value) {
  const raw = normalizeString(value);
  const chineseStatuses = {
    草稿: 'DRAFT',
    已发布: 'PUBLISHED',
    公开: 'PUBLISHED',
    已归档: 'ARCHIVED',
    隐藏: 'ARCHIVED',
  };
  const status = chineseStatuses[raw] || raw.toUpperCase();
  return POST_STATUSES.includes(status) ? status : 'DRAFT';
}

function normalizeUiLanguage(value) {
  return value === 'en' ? 'en' : 'zh';
}

function getUiText(language) {
  return UI_TEXT[language === 'zh' ? 'zh' : 'en'];
}

function getStatusLabel(status, language) {
  const labels = STATUS_LABELS[language === 'zh' ? 'zh' : 'en'];
  return labels[status] || status;
}

function toBoolean(value, fallback) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const lowered = value.trim().toLowerCase();
    if (['true', 'yes', '1'].includes(lowered)) return true;
    if (['false', 'no', '0'].includes(lowered)) return false;
  }
  return Boolean(fallback);
}

function normalizeTags(value) {
  if (value === undefined || value === null) return undefined;
  if (Array.isArray(value)) {
    return value.map(normalizeString).filter(Boolean);
  }
  const text = normalizeString(value);
  if (!text) return undefined;
  return text.split(',').map((item) => item.trim()).filter(Boolean);
}

function normalizeDate(value) {
  if (value === undefined || value === null || value === '') return undefined;
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString();
  const text = normalizeString(value);
  if (!text) return undefined;
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toISOString();
}

function formatReadableDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return normalizeString(value);

  const pad = (number) => String(number).padStart(2, '0');
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
  ].join('-') + ' ' + [
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds()),
  ].join(':');
}

function errorMessage(error) {
  if (error && error.message) return error.message;
  return String(error);
}

function isNotFoundError(error) {
  return errorMessage(error).includes('文章不存在');
}

class ConfirmModal extends Modal {
  constructor(app, options) {
    super(app);
    this.options = options;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl('h2', { text: this.options.title });
    contentEl.createEl('p', { text: this.options.message, cls: 'papergrid-publisher-warning' });

    new Setting(contentEl)
      .addButton((button) => {
        button
          .setButtonText('取消')
          .onClick(() => this.close());
      })
      .addButton((button) => {
        button
          .setButtonText(this.options.confirmText)
          .setWarning()
          .onClick(async () => {
            this.close();
            try {
              await this.options.onConfirm();
            } catch (error) {
              console.error(error);
              new Notice(errorMessage(error));
            }
          });
      });
  }

  onClose() {
    this.contentEl.empty();
  }
}

class PaperGridPropertiesModal extends Modal {
  constructor(app, file, language, plugin) {
    super(app);
    this.file = file;
    this.language = language;
    this.plugin = plugin;
    this.categories = [];
  }

  onOpen() {
    this.render();
    this.loadCategories();
  }

  render() {
    const { contentEl } = this;
    const frontmatter = getFrontmatter(this.app, this.file);
    const values = {
      excerpt: firstFrontmatterString(frontmatter, FIELDS.excerpt),
      coverImage: firstFrontmatterString(frontmatter, FIELDS.coverImage),
      category: firstFrontmatterString(frontmatter, FIELDS.category) || firstFrontmatterString(frontmatter, FIELDS.categoryId),
      tagIds: tagsToText(firstExistingFrontmatterValue(frontmatter, FIELDS.tags)),
    };

    contentEl.empty();
    contentEl.createEl('h2', { text: 'PaperGrid 笔记属性' });

    new Setting(contentEl)
      .setName('摘要')
      .setDesc('写入“摘要”')
      .addTextArea((text) => {
        text
          .setPlaceholder('文章摘要')
          .setValue(values.excerpt)
          .onChange((value) => {
            values.excerpt = value;
          });
        text.inputEl.rows = 3;
      });

    new Setting(contentEl)
      .setName('封面 URL')
      .setDesc('写入“封面URL”')
      .addText((text) => {
        text
          .setPlaceholder('https://example.com/cover.jpg')
          .setValue(values.coverImage)
          .onChange((value) => {
            values.coverImage = value;
          });
      });

    new Setting(contentEl)
      .setName('分类')
      .setDesc('选择已创建分类，写入“分类”')
      .addDropdown((dropdown) => {
        dropdown.addOption('', '不设置分类');
        for (const category of this.categories) {
          dropdown.addOption(category.name, category.name);
        }
        const knownCategory = this.categories.some((category) => category.name === values.category);
        if (values.category && !knownCategory) {
          dropdown.addOption(values.category, values.category);
        }
        dropdown
          .setValue(values.category)
          .onChange((value) => {
            values.category = value;
          });
      });

    new Setting(contentEl)
      .setName('标签')
      .setDesc('写入“标签”，多个标签用英文逗号分隔')
      .addTextArea((text) => {
        text
          .setPlaceholder('NFC, Frp')
          .setValue(values.tagIds)
          .onChange((value) => {
            values.tagIds = value;
          });
        text.inputEl.rows = 2;
      });

    new Setting(contentEl)
      .addButton((button) => {
        button
          .setButtonText('取消')
          .onClick(() => this.close());
      })
      .addButton((button) => {
        button
          .setButtonText('保存')
          .setCta()
          .onClick(async () => {
            await this.saveValues(values);
            this.close();
            new Notice('已更新 PaperGrid 笔记属性');
          });
      });
  }

  async saveValues(values) {
    await this.app.fileManager.processFrontMatter(this.file, (frontmatter) => {
      const keys = getWritePropertyKeys(this.language);
      setOrDelete(frontmatter, keys.excerpt, values.excerpt);
      setOrDelete(frontmatter, keys.coverImage, values.coverImage);
      setOrDelete(frontmatter, keys.category, values.category);
      deleteAlternateKeys(frontmatter, FIELDS.excerpt, keys.excerpt);
      deleteAlternateKeys(frontmatter, FIELDS.coverImage, keys.coverImage);
      deleteAlternateKeys(frontmatter, FIELDS.category, keys.category);
      deleteAlternateKeys(frontmatter, FIELDS.categoryId, keys.category);

      const tagIds = normalizeTags(values.tagIds);
      if (tagIds && tagIds.length > 0) {
        frontmatter[keys.tags] = tagIds;
      } else {
        delete frontmatter[keys.tags];
      }
      deleteAlternateKeys(frontmatter, FIELDS.tags, keys.tags);
    });
  }

  onClose() {
    this.contentEl.empty();
  }

  async loadCategories() {
    try {
      this.categories = await this.plugin.fetchCategories();
      this.render();
    } catch (error) {
      console.error(error);
      new Notice(errorMessage(error));
    }
  }
}

function setOrDelete(record, key, value) {
  const normalized = normalizeString(value);
  if (normalized) {
    record[key] = normalized;
  } else {
    delete record[key];
  }
}

function tagsToText(value) {
  const tags = normalizeTags(value);
  return tags ? tags.join(', ') : '';
}

class PaperGridPublisherSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    const language = this.plugin.getEffectiveLanguage();
    const text = getUiText(language);
    containerEl.empty();

    containerEl.createEl('h2', { text: text.settingsTitle });

    new Setting(containerEl)
      .setName(text.languageName)
      .setDesc(text.languageDesc)
      .addDropdown((dropdown) => {
        dropdown
          .addOption('zh', '中文')
          .addOption('en', 'English')
          .setValue(normalizeUiLanguage(this.plugin.settings.language))
          .onChange(async (value) => {
            this.plugin.settings.language = normalizeUiLanguage(value);
            await this.plugin.saveSettings();
            new Notice(getUiText(value).languageChanged);
            this.display();
          });
      });

    new Setting(containerEl)
      .setName(text.baseUrlName)
      .setDesc(text.baseUrlDesc)
      .addText((text) => {
        text
          .setPlaceholder('http://localhost:6066')
          .setValue(this.plugin.settings.baseUrl)
          .onChange(async (value) => {
            this.plugin.settings.baseUrl = value.trim();
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName(text.apiKeyName)
      .setDesc(text.apiKeyDesc)
      .addText((input) => {
        input.inputEl.type = 'password';
        input
          .setPlaceholder('eak_xxxxx')
          .setValue(this.plugin.settings.apiKey)
          .onChange(async (value) => {
            this.plugin.settings.apiKey = value.trim();
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName(text.authModeName)
      .setDesc(text.authModeDesc)
      .addDropdown((dropdown) => {
        dropdown
          .addOption('x-api-key', 'x-api-key')
          .addOption('bearer', 'Authorization Bearer')
          .setValue(AUTH_MODES.includes(this.plugin.settings.authMode) ? this.plugin.settings.authMode : 'x-api-key')
          .onChange(async (value) => {
            this.plugin.settings.authMode = value;
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName(text.defaultStatusName)
      .setDesc(text.defaultStatusDesc)
      .addDropdown((dropdown) => {
        for (const status of POST_STATUSES) {
          dropdown.addOption(status, getStatusLabel(status, language));
        }
        dropdown
          .setValue(normalizeStatus(this.plugin.settings.defaultStatus))
          .onChange(async (value) => {
            this.plugin.settings.defaultStatus = value;
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName(text.updatePublishedAtOnSyncName)
      .setDesc(text.updatePublishedAtOnSyncDesc)
      .addToggle((toggle) => {
        toggle
          .setValue(Boolean(this.plugin.settings.updatePublishedAtOnSync))
          .onChange(async (value) => {
            this.plugin.settings.updatePublishedAtOnSync = value;
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName(text.autoInitPropertiesOnCreateName)
      .setDesc(text.autoInitPropertiesOnCreateDesc)
      .addToggle((toggle) => {
        toggle
          .setValue(Boolean(this.plugin.settings.autoInitPropertiesOnCreate))
          .onChange(async (value) => {
            this.plugin.settings.autoInitPropertiesOnCreate = value;
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName(text.autoCategoryFromFolderOnCreateName)
      .setDesc(text.autoCategoryFromFolderOnCreateDesc)
      .addToggle((toggle) => {
        toggle
          .setValue(Boolean(this.plugin.settings.autoCategoryFromFolderOnCreate))
          .onChange(async (value) => {
            this.plugin.settings.autoCategoryFromFolderOnCreate = value;
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName(text.defaultLocaleName)
      .setDesc(text.defaultLocaleDesc)
      .addText((input) => {
        input
          .setPlaceholder('zh')
          .setValue(this.plugin.settings.defaultLocale)
          .onChange(async (value) => {
            this.plugin.settings.defaultLocale = value.trim() || 'zh';
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName(text.pullFolderModeName)
      .setDesc(text.pullFolderModeDesc)
      .addDropdown((dropdown) => {
        for (const mode of PULL_FOLDER_MODES) {
          dropdown.addOption(mode, text.pullFolderModeOptions[mode]);
        }
        dropdown
          .setValue(PULL_FOLDER_MODES.includes(this.plugin.settings.pullFolderMode)
            ? this.plugin.settings.pullFolderMode
            : DEFAULT_SETTINGS.pullFolderMode)
          .onChange(async (value) => {
            this.plugin.settings.pullFolderMode = PULL_FOLDER_MODES.includes(value)
              ? value
              : DEFAULT_SETTINGS.pullFolderMode;
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName(text.pullFolderName)
      .setDesc(text.pullFolderDesc)
      .addText((input) => {
        input
          .setPlaceholder(DEFAULT_SETTINGS.pullFolder)
          .setValue(this.plugin.settings.pullFolder || DEFAULT_SETTINGS.pullFolder)
          .onChange(async (value) => {
            this.plugin.settings.pullFolder = normalizeVaultFolder(value) || DEFAULT_SETTINGS.pullFolder;
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName(text.pullGroupByCategoryName)
      .setDesc(text.pullGroupByCategoryDesc)
      .addToggle((toggle) => {
        toggle
          .setValue(Boolean(this.plugin.settings.pullGroupByCategory))
          .onChange(async (value) => {
            this.plugin.settings.pullGroupByCategory = value;
            await this.plugin.saveSettings();
          });
      });

    renderHelpBox(containerEl, text);
  }
}

function renderHelpBox(containerEl, text) {
  const box = containerEl.createDiv({ cls: 'papergrid-publisher-help' });
  box.createDiv({ cls: 'papergrid-publisher-help-title', text: text.helpTitle });

  const fields = box.createDiv({ cls: 'papergrid-publisher-help-fields' });
  for (const [label, keys] of text.helpFields) {
    const item = fields.createDiv({ cls: 'papergrid-publisher-help-field' });
    item.createSpan({ cls: 'papergrid-publisher-help-label', text: label });
    item.createSpan({ cls: 'papergrid-publisher-help-key', text: keys });
  }

  box.createDiv({ cls: 'papergrid-publisher-help-note', text: text.permissionHint });
}
