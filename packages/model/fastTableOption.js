import {ElMessage} from "element-plus";
import md5 from "md5";
import * as util from '../util/util.js'
import {post} from "../util/http.js";
import {openDialog} from "../util/dialog.js";
import {getFromSessionStorage, setToSessionStorage} from "../util/cache.js";
import ExportConfirm from "../components/table/src/export-confirm.vue";
import ImportConfirm from "../components/table/src/import-confirm.vue";
import {buildExportRequest} from "../components/table/src/export-util.js";
import Cond from './cond.js'
import {t} from '../i18n/index.js'

/**
 * 默认的固定筛选条件: 空数组。显式标注类型, 以支持"数组或返回Conds数组的函数"两种配置
 * @type {any[] | ((scope?: any) => any[])}
 */
const DEFAULT_CONDS = [];

/**
 * 默认布尔开关: true。显式标注类型, 以支持"布尔值或返回布尔值的函数"两种配置
 * @type {boolean | ((scope: any) => boolean)}
 */
const DEFAULT_TRUE = true;
/**
 * 默认布尔开关: false。显式标注类型, 以支持"布尔值或返回布尔值的函数"两种配置
 * @type {boolean | ((scope: any) => boolean)}
 */
const DEFAULT_FALSE = false;

/**
 * @typedef {import('vue').ComponentPublicInstance} ComponentInstance
 */
class FastTableOption {
    /**
     * 当前组件。一般配置当前组件(this), 这样钩子函数中可以使用this
     * @type {ComponentInstance | null}
     */
    context;
    ref; // FastTable组件的this引用, 不对外提供配置
    /**
     * 唯一id值。用于浏览器缓存时不同fast-table之间的隔离，不配置则内部默认生成(取baseUrl)
     * @type {string}
     */
    id = ''; // 用于在全局标识唯一FastTable实例：涉及一些localStorage数据, 默认取值为${baseUrl}
    /**
     * 表格标题。配置后默认会显示在表格上方
     * @type {string}
     */
    title = '';
    /**
     * 是否显示标题。默认true
     * @type {boolean | ((scope: any) => boolean)}
     */
    showTitle = true; // 是否显示标题
    /**
     * 表格Rest接口的根path。
     * @type {string}
     */
    baseUrl = ''; // 内部接口的根url
    /**
     * 表格分页接口path。默认 ${baseUrl}/page
     * @type {string}
     */
    pageUrl = '';
    /**
     * 列表url: 默认为${baseUrl}/list
     * @type {string}
     */
    listUrl = '';
    /**
     * 新增url: 默认为${baseUrl}/insert
     * @type {string}
     */
    insertUrl = '';
    /**
     * 批量新增url: 默认为${baseUrl}/insert/batch
     * @type {string}
     */
    batchInsertUrl = '';
    /**
     * 更新url: 默认为${baseUrl}/update
     * @type {string}
     */
    updateUrl = '';
    /**
     * 批量更新url: 默认为${baseUrl}/update/batch
     * @type {string}
     */
    batchUpdateUrl = '';
    /**
     * 删除url: 默认为${baseUrl}/delete
     * @type {string}
     */
    deleteUrl = '';
    /**
     * 批量删除url: 默认为${baseUrl}/delete/batch
     * @type {string}
     */
    batchDeleteUrl = '';
    /**
     * 文件上传接口: 默认为${baseUrl}/upload
     * @type {string}
     */
    uploadUrl = '';
    /**
     * 数据导出接口: 默认为${baseUrl}/export
     * @type {string}
     */
    exportUrl = '';
    /**
     * 数据导入接口: 默认为${baseUrl}/import
     * @type {string}
     */
    importUrl = '';
    /**
     * 存在性判断接口path: 默认为${baseUrl}/exists
     * @type {string}
     */
    existsUrl = '';
    /**
     * 是否启用双击编辑。默认true
     * @type {boolean | ((scope: any) => boolean)}
     */
    enableDblClickEdit = true;
    /**
     * 是否启用表格多选。默认启用
     * @type {boolean | ((scope: any) => boolean)}
     */
    enableMulti = false;
    /**
     * 是否启用序号列
     * @type {boolean | ((scope: any) => boolean)}
     */
    enableIndex = false;
    /**
     * 启用列过滤：即动筛。默认启用，若为false, 则表头均无法点击
     * @type {boolean | ((scope: any) => boolean)}
     */
    enableColumnFilter = true;
    /**
     * 启用动筛面板中的Distinct Filter。默认启用，后端未提供/list接口时应设为false
     * @type {boolean | ((scope: any) => boolean)}
     */
    enableDistinctFilter = true;
    /**
     * 是否启用过滤条件缓存(页面刷新后过滤条件不丢失),若为true则缓存到session中,有效期为会话。默认启用
     * @type {boolean | ((scope: any) => boolean)}
     */
    enableFilterCache = true;
    /**
     * 是否启用地址栏条件透传。默认开启。
     * 首次挂载时移除已成功生成动筛的地址栏参数，后续动筛操作不回写地址栏。
     * 仅透传动筛, 不同步分页、排序、快筛、简筛、存筛、condExtra和固定conds。
     * 比较符使用与Opt键名一致的小写别名, 例如: ?age.ge=18、?name.like=张、?deleted.null=1
     * @type {boolean}
     */
    urlFilter = true;
    /**
     * /list接口响应的缓存时长(秒)。默认0(不缓存), 用于下拉选项等基于/list的场景防止高频重复请求; 设为小于等于 0可关闭缓存
     * @type {number}
     */
    listCacheSeconds = 0;
    /**
     * 是否延迟加载分页数据，即不立即加载数据。默认false，若设置true, 则表格渲染后不立即加载数据，需要手动触发加载。
     * @type {boolean | ((scope: any) => boolean)}
     */
    lazyLoad = false;
    /**
     * 编辑模式。可选值: inline/form, 默认为inline,即双击行内编辑，若配置为form，则双击将打开弹窗。
     * @type {string}
     */
    editType = 'inline'; // inline/form
    /**
     * 是否允许分页查询。默认为true。若为false, 则查询等按钮会隐藏, 一般静态表格(前端静态数据)有用。
     * @type {boolean | ((scope: any) => boolean)}
     */
    queryable = true;
    /**
     * 是否支持内置新建功能。默认为true
     * @type {boolean | ((scope: any) => boolean)}
     */
    insertable = true;
    /**
     * 是否支持内置编辑。默认true
     * @type {boolean | ((scope: any) => boolean)}
     */
    updatable = true;
    /**
     * 是否支持批量编辑。默认true。仅在updatable为true时生效
     * @type {boolean | ((scope: any) => boolean)}
     */
    batchUpdatable = true;
    /**
     * 是否支持内置删除。默认true
     * @type {boolean | ((scope: any) => boolean)}
     */
    deletable = true;
    /**
     * 是否支持导出。默认true
     * @type {boolean | ((scope: any) => boolean)}
     */
    exportable = true;
    /**
     * 是否支持导入。默认false
     * @type {boolean | ((scope: any) => boolean)}
     */
    importable = false;
    /**
     * 主键字段名。默认为"id"。必须正确设置，否则更新、删除等功能无法使用。
     * @type {string}
     */
    idField = 'id';
    /**
     * "创建时间"的字段名。如果配置了，则内部动态构造3个存筛(当天/当周/当月), 此值必须为显示列
     * @type {string}
     */
    createTimeField = '';
    /**
     * TODO 待实现 父子表级联(父表取choseRow作为选中的行)
     * @type {{map: Object | ObjectConstructor, option: FastTableOption}}
     */
    parent = {
        option: FastTableOption, // 父表的option
        map: Object // 指定映射关系, 例如: {parentId: 'id'} —— 表示当前option中的parentId值关联 parent.option的id值, 以此作为构建当前表的预置筛选条件, 限定关联条件; 支持多个关联key映射
    };
    /**
     * 表格默认的排序字段。默认依次取createTimeField、idField
     */
    sortField;
    /**
     * 降序。若为false, 则为升序
     * @type {boolean}
     */
    sortDesc = true;
    /**
     * 配置【更多】下拉功能按钮。定义: {label: String, click: Function<Promise>, icon: Component, showable: Boolean|Function<Boolean>, disable: Boolean|Function<Boolean>, }
     * @type {[]}
     */
    moreButtons = [];
    /**
     * 分页条配置
     * @type {{layout: string, size: number, "page-sizes": number[]}}
     */
    pagination = {
        layout: 'total, sizes, prev, pager, next, jumper', 'page-sizes': [10, 20, 50, 100, 200], size: 10
    };
    /**
     * 样式配置
     * @type {{flexHeight: boolean, quickFilterGridGap: string, formLabelWidth: string, formLayout: null, quickFilterSpan: number|string, showQuickFilterBtn: boolean, bodyRowHeight: string, size: string}}
     */
    style = {
        flexHeight: false, // 表格是否使用弹性高度: 自适应高度, 撑满全屏
        bodyRowHeight: '50px', // 行高
        size: 'default',  // 尺寸
        formLabelWidth: 'auto', // 表单标签宽度:
        formLayout: null, // 表单布局: 只作用于form表单, 对快筛和行内编辑无效。内容为列名、|、和, 组成的字符，指示新增、编辑时表单的控件布局。不指定则默认按顺序
        quickFilterSpan: 3, // 快筛每行几个筛选项
        quickFilterGridGap: '10px 20px', // 快筛项之间的间距(grid布局中的gap)
        showQuickFilterBtn: false // 展示快筛按钮
    };
    /**
     * render函数。当前FastTableOption对应的表格若被pick时有用
     * @type {Function}
     */
    render; // 渲染函数, 当前table需要被pick时有用
    /**
     * 内置固定的筛选条件。将始终在分页查询条件里，无法被用户取消。
     * 支持两种配置:
     * 1. 数组: 例如 [{col: 'name', opt: '=', val: '曹操'}]
     * 2. 函数: (scope) => Cond[], 每次查询时调用, 可用于动态生成条件, 函数内this指向当前FastTableOption,
     *    行内编辑加载选项时scope为{editRow}, 供"当前行其它字段参与筛选"这类级联场景使用
     * @type {Cond[] | (() => Cond[])}
     */
    conds = []; // 固定的筛选条件，内部无法取消
    /**
     * 开发者预置的条件组——即存筛，例如: [{label: '成年男孩', conds: [{col: 'sex', val: '1'}, {col: 'age', opt: Opt.LE, val: 18}], extra: {}}] <br/>
     * 注意: 要求conds中每个col都必须启用了filter，只要有一项未启用则整个筛选组无效。extra 为自定义的扩展属性，注意: 若同时勾选了多个存筛，多个存筛定义了同名扩展属性，则后者覆盖前者
     * @type {[]}
     */
    condGroups = [];
    /**
     * 扩展的查询条件, 可配合#quickFilter插槽使用。例如配置了keyword(表格中并不存在此列), 则可将query.extra.keyword绑定到自定义输入控件上，
     * 后端配合针对此值做自定义筛选功能。
     * @type {{}}
     */
    condExtra = {};
    /**
     * 重置按钮点击前触发的钩子函数
     * @type {Function}
     */
    beforeReset;
    /**
     * 分页请求前触发的钩子函数
     * @type {Function}
     */
    beforeLoad;
    /**
     * 分页请求成功后的钩子函数
     * @type {Function}
     */
    loadSuccess;
    /**
     * 分页请求失败后的钩子函数
     * @type {Function}
     */
    loadFail;
    /**
     * 进入新建前(行内模式新增一行前，表单模式为弹窗前)的钩子函数
     * @type {Function}
     */
    beforeToInsert;
    /**
     * 插入请求前执行的钩子函数
     * @type {Function}
     */
    beforeInsert;
    /**
     * 插入成功后的钩子函数
     * @type {Function}
     */
    insertSuccess;
    /**
     * 插入失败后的钩子函数
     * @type {Function}
     */
    insertFail;
    /**
     * 进入更新模式前的钩子函数(行内模式为行切换为可编辑模式前，表单模式为弹窗前)
     * @type {Function}
     */
    beforeToUpdate;
    /**
     * 更新请求前的钩子函数
     * @type {Function}
     */
    beforeUpdate;
    /**
     * 更新成功后的钩子函数。
     * @type {Function}
     */
    updateSuccess;
    /**
     * 更新失败后的钩子函数
     * @type {Function}
     */
    updateFail;
    /**
     * 删除提示前的钩子函数
     * @type {Function}
     */
    beforeDeleteTip;
    /**
     * 删除请求前的钩子函数
     * @type {Function}
     */
    beforeDelete;
    /**
     * 删除请求成功后的钩子函数
     * @type {Function}
     */
    deleteSuccess;
    /**
     * 删除请求失败后的钩子函数
     * @type {Function}
     */
    deleteFail;
    /**
     * 点击取消按钮前的钩子函数(处于新建、编辑模式时会有取消按钮)
     * @type {Function}
     */
    beforeCancel;
    /**
     * 导出请求前的钩子函数
     * @type {Function}
     */
    beforeExport;
    /**
     * 导出成功后的钩子函数
     * @type {Function}
     */
    exportSuccess;
    /**
     * 导出失败后的钩子函数
     * @type Function
     */
    exportFail; // 导出失败后
    /**
     * 导入请求前的钩子函数。可用于在导入前做校验, 或结合importExtra动态调整参数
     * @type {Function}
     */
    beforeImport;
    /**
     * 导入成功后的钩子函数
     * @type {Function}
     */
    importSuccess;
    /**
     * 导入失败后的钩子函数(包含请求失败以及success=false)
     * @type {Function}
     */
    importFail;
    /**
     * 导入时额外携带的参数。可以为对象, 也可以为函数(scope为{columns, pageQuery}), 最终以json字符串随导入请求提交。
     * 后端可在beforeImport钩子中获取, 例如传入{customerId: 1}以限定导入数据归属某客户
     * @type {Object | Function}
     */
    importExtra = {};

    static $http; // Axios实例
    static $router; // VueRouter实例

    constructor({
                    context,
                    id = '',
                    title = '',
                    showTitle = DEFAULT_TRUE,
                    module = '', // deprecated 1.6, 替换为baseUrl
                    baseUrl = '',
                    pageUrl = '',
                    listUrl = '',
                    insertUrl = '',
                    batchInsertUrl = '',
                    updateUrl = '',
                    batchUpdateUrl = '',
                    deleteUrl = '',
                    batchDeleteUrl = '',
                    uploadUrl = '',
                    exportUrl = '',
                    importUrl = '',
                    existsUrl = '',
                    enableDblClickEdit = DEFAULT_TRUE,
                    enableMulti = DEFAULT_FALSE,
                    enableIndex = DEFAULT_FALSE,
                    enableColumnFilter = DEFAULT_TRUE,
                    enableDistinctFilter = DEFAULT_TRUE,
                    enableFilterCache = DEFAULT_TRUE,
                    urlFilter = true,
                    listCacheSeconds = 0,
                    lazyLoad = DEFAULT_FALSE,
                    editType = 'inline',
                    queryable = DEFAULT_TRUE,
                    insertable = DEFAULT_TRUE,
                    updatable = DEFAULT_TRUE,
                    batchUpdatable = DEFAULT_TRUE,
                    deletable = DEFAULT_TRUE,
                    exportable = DEFAULT_TRUE,
                    importable = DEFAULT_FALSE,
                    importExtra = {},
                    idField = 'id',
                    createTimeField = '',
                    sortField = '',
                    sortDesc = true,
                    moreButtons = [],
                    pagination = {
                        layout: 'total, sizes, prev, pager, next, jumper',
                        'page-sizes': [10, 20, 50, 100, 200],
                        size: 10
                    },
                    style = {},
                    render = () => [],
                    conds = DEFAULT_CONDS,
                    condGroups = [],
                    condExtra = {},
                    beforeReset = ({query}) => Promise.resolve(),
                    beforeLoad = ({query}) => Promise.resolve(),
                    loadSuccess = ({query, res}) => Promise.resolve(res), // res为数据而非response
                    loadFail = ({query, error}) => Promise.resolve(),
                    beforeToInsert = (rows) => Promise.resolve(),
                    beforeInsert = ({fatRows, rows, editRows}) => Promise.resolve(editRows),
                    insertSuccess = ({fatRows, rows, editRows, res}) => Promise.resolve(),
                    insertFail = ({fatRows, rows, editRows, error}) => Promise.resolve(),
                    beforeToUpdate = ({fatRows, rows}) => Promise.resolve(),
                    beforeUpdate = ({fatRows, rows, editRows}) => Promise.resolve(editRows),
                    updateSuccess = ({fatRows, rows, editRows, res}) => Promise.resolve(),
                    updateFail = ({fatRows, rows, editRows, error}) => Promise.resolve(),
                    beforeDeleteTip = ({fatRows, rows}) => Promise.resolve(),
                    beforeDelete = ({fatRows, rows}) => Promise.resolve(rows),
                    deleteSuccess = ({fatRows, rows, res}) => Promise.resolve(),
                    deleteFail = ({fatRows, rows, error}) => Promise.resolve(),
                    beforeCancel = ({fatRows, rows, status}) => Promise.resolve(),
                    beforeExport = ({columns, pageQuery}) => Promise.resolve(columns),
                    exportSuccess = ({columns, pageQuery, data}) => Promise.resolve(),
                    exportFail = ({columns, pageQuery, error}) => Promise.resolve(),
                    beforeImport = ({columns, pageQuery}) => Promise.resolve(),
                    importSuccess = ({columns, pageQuery, result}) => Promise.resolve(),
                    importFail = ({columns, pageQuery, result, error}) => Promise.resolve()
                }) {
        util.assert(util.isString(title), 'title必须为字符串')
        util.assert(util.isBoolean(showTitle) || util.isFunction(showTitle), 'showTitle必须为布尔值或返回布尔值的函数')
        util.assert(util.isString(id), 'id必须为字符串')
        util.assert(util.isString(module), 'module必须为字符串')
        util.assert(util.isString(baseUrl), 'baseUrl必须是字符串')
        util.assert(util.isBoolean(enableDblClickEdit) || util.isFunction(enableDblClickEdit), 'enableDblClickEdit必须为布尔值或返回布尔值的函数')
        util.assert(util.isBoolean(enableMulti) || util.isFunction(enableMulti), 'enableMulti必须为布尔值或返回布尔值的函数')
        util.assert(util.isBoolean(enableIndex) || util.isFunction(enableIndex), 'enableIndex必须为布尔值或返回布尔值的函数')
        util.assert(util.isBoolean(enableColumnFilter) || util.isFunction(enableColumnFilter), 'enableColumnFilter必须为布尔值或返回布尔值的函数')
        util.assert(util.isBoolean(enableDistinctFilter) || util.isFunction(enableDistinctFilter), 'enableDistinctFilter必须为布尔值或返回布尔值的函数')
        util.assert(util.isBoolean(enableFilterCache) || util.isFunction(enableFilterCache), 'enableFilterCache必须为布尔值或返回布尔值的函数')
        util.assert(util.isBoolean(urlFilter), 'urlFilter必须为布尔值')
        util.assert(util.isNumber(listCacheSeconds), 'listCacheSeconds必须是数字(单位: 秒)')
        util.assert(util.isBoolean(lazyLoad) || util.isFunction(lazyLoad), 'lazyLoad必须为布尔值或返回布尔值的函数')
        util.assert(['inline', 'form'].includes(editType), 'editType必须为inline或form')
        util.assert(util.isBoolean(queryable) || util.isFunction(queryable), 'queryable必须为布尔值或返回布尔值的函数')
        util.assert(util.isBoolean(insertable) || util.isFunction(insertable), 'insertable必须为布尔值或返回布尔值的函数')
        util.assert(util.isBoolean(updatable) || util.isFunction(updatable), 'updatable必须为布尔值或返回布尔值的函数')
        util.assert(util.isBoolean(batchUpdatable) || util.isFunction(batchUpdatable), 'batchUpdatable必须为布尔值或返回布尔值的函数')
        util.assert(util.isBoolean(deletable) || util.isFunction(deletable), 'deletable必须为布尔值或返回布尔值的函数')
        util.assert(util.isBoolean(exportable) || util.isFunction(exportable), 'exportable必须为布尔值或返回布尔值的函数')
        util.assert(util.isBoolean(importable) || util.isFunction(importable), 'importable必须为布尔值或返回布尔值的函数')
        util.assert(util.isObject(importExtra) || util.isFunction(importExtra), 'importExtra必须为对象或返回对象的函数')
        util.assert(util.isString(idField), 'idField必须为字符串')
        util.assert(util.isString(createTimeField), 'createTimeField必须为字符串')
        util.assert(util.isString(sortField), 'sortField必须为字符串')
        util.assert(util.isBoolean(sortDesc), 'sortDesc必须为布尔值')
        util.assert(util.isArray(moreButtons), 'moreButtons必须是数组')
        util.assert(util.isObject(pagination), 'pagination必须是对象')
        util.assert(util.isFunction(beforeReset), 'beforeReset必须为函数')
        util.assert(util.isFunction(beforeLoad), 'beforeLoad必须为函数')
        util.assert(util.isFunction(loadSuccess), 'loadSuccess必须为函数')
        util.assert(util.isFunction(loadFail), 'loadFail必须为函数')
        util.assert(util.isFunction(beforeToInsert), 'beforeToInsert必须为函数')
        util.assert(util.isFunction(beforeInsert), 'beforeInsert必须为函数')
        util.assert(util.isFunction(insertSuccess), 'insertSuccess必须为函数')
        util.assert(util.isFunction(insertFail), 'insertFail必须为函数')
        util.assert(util.isFunction(beforeToUpdate), 'beforeToUpdate必须为函数')
        util.assert(util.isFunction(beforeUpdate), 'beforeUpdate必须为函数')
        util.assert(util.isFunction(updateSuccess), 'updateSuccess必须为函数')
        util.assert(util.isFunction(updateFail), 'updateFail必须为函数')
        util.assert(util.isFunction(beforeDeleteTip), 'beforeDeleteTip必须为函数')
        util.assert(util.isFunction(beforeDelete), 'beforeDelete必须为函数')
        util.assert(util.isFunction(deleteSuccess), 'deleteSuccess必须为函数')
        util.assert(util.isFunction(deleteFail), 'deleteFail必须为函数')
        util.assert(util.isFunction(beforeCancel), 'beforeCancel必须为函数')
        util.assert(util.isFunction(render), "render必须是一个函数")
        util.assert(util.isFunction(beforeExport), "beforeExport必须是一个函数")
        util.assert(util.isFunction(exportSuccess), "exportSuccess必须是一个函数")
        util.assert(util.isFunction(exportFail), "exportFail必须是一个函数")
        util.assert(util.isFunction(beforeImport), "beforeImport必须是一个函数")
        util.assert(util.isFunction(importSuccess), "importSuccess必须是一个函数")
        util.assert(util.isFunction(importFail), "importFail必须是一个函数")
        util.assert(util.isArray(conds) || util.isFunction(conds), "conds必须是Cond数组或返回Cond数组的函数")
        util.assert(util.isArray(condGroups), 'condGroups必须是数组')
        util.assert(util.isObject(condExtra), 'condExtra必须是对象')

        this.context = context;
        this.title = title;
        this.showTitle = showTitle;
        this.baseUrl = util.defaultIfBlank(baseUrl, module);
        this.id = util.defaultIfBlank(id, this.baseUrl)
        this.pageUrl = util.defaultIfBlank(pageUrl, this.baseUrl + '/page');
        this.listUrl = util.defaultIfBlank(listUrl, this.baseUrl + '/list');
        this.insertUrl = util.defaultIfBlank(insertUrl, this.baseUrl + '/insert');
        this.batchInsertUrl = util.defaultIfBlank(batchInsertUrl, this.baseUrl + '/insert/batch');
        this.updateUrl = util.defaultIfBlank(updateUrl, this.baseUrl + '/update');
        this.batchUpdateUrl = util.defaultIfBlank(batchUpdateUrl, this.baseUrl + '/update/batch');
        this.deleteUrl = util.defaultIfBlank(deleteUrl, this.baseUrl + '/delete');
        this.batchDeleteUrl = util.defaultIfBlank(batchDeleteUrl, this.baseUrl + '/delete/batch');
        this.uploadUrl = util.defaultIfBlank(uploadUrl, this.baseUrl + '/upload');
        this.exportUrl = util.defaultIfBlank(exportUrl, this.baseUrl + '/export');
        this.importUrl = util.defaultIfBlank(importUrl, this.baseUrl + '/import');
        this.existsUrl = util.defaultIfBlank(existsUrl, this.baseUrl + '/exists');
        this.enableDblClickEdit = enableDblClickEdit;
        this.enableMulti = enableMulti;
        this.enableIndex = enableIndex;
        this.enableColumnFilter = enableColumnFilter;
        this.enableDistinctFilter = enableDistinctFilter;
        this.enableFilterCache = enableFilterCache;
        this.urlFilter = urlFilter;
        this.listCacheSeconds = listCacheSeconds;
        this.lazyLoad = lazyLoad;
        this.editType = editType;
        this.queryable = queryable;
        this.insertable = insertable;
        this.updatable = updatable;
        this.batchUpdatable = batchUpdatable;
        this.deletable = deletable;
        this.exportable = exportable;
        this.importable = importable;
        this.importExtra = importExtra;
        this.idField = idField;
        this.createTimeField = createTimeField;
        this.sortField = util.defaultIfBlank(sortField, util.defaultIfBlank(createTimeField, idField));
        this.sortDesc = sortDesc;
        this.moreButtons = moreButtons;
        util.mergeValue(this.pagination, pagination, true, true)
        util.mergeValue(this.style, style, true, true)
        this.conds = typeof conds === 'function' ? conds : conds.map(c => Cond.build(c));
        this.condGroups = condGroups;
        this.condExtra = condExtra;

        this.beforeReset = beforeReset;
        this.beforeLoad = beforeLoad;
        this.loadSuccess = loadSuccess;
        this.loadFail = loadFail;

        this.beforeToInsert = beforeToInsert;
        this.beforeInsert = beforeInsert;
        this.insertSuccess = insertSuccess;
        this.insertFail = insertFail;

        this.beforeToUpdate = beforeToUpdate;
        this.beforeUpdate = beforeUpdate;
        this.updateSuccess = updateSuccess;
        this.updateFail = updateFail;

        this.beforeDeleteTip = beforeDeleteTip;
        this.beforeDelete = beforeDelete;
        this.deleteSuccess = deleteSuccess;
        this.deleteFail = deleteFail;

        this.beforeCancel = beforeCancel;

        this.render = render;
        this.beforeExport = beforeExport;
        this.exportSuccess = exportSuccess;
        this.exportFail = exportFail;
        this.beforeImport = beforeImport;
        this.importSuccess = importSuccess;
        this.importFail = importFail;
    }

    /**
     * 获取内置固定筛选条件。
     * conds配置为函数时, 每次调用都会重新执行该函数, 以便动态生成条件
     * @param scope {any} 行内编辑加载选项时传入{editRow}等上下文; 普通列表/筛选查询不传
     * @return {Cond[]}
     */
    getConds(scope) {
        if (typeof this.conds === 'function') {
            const conds = this.conds(scope);
            util.assert(Array.isArray(conds), 'conds函数必须返回Conds数组!')
            return conds.map(c => Cond.build(c))
        }
        return this.conds
    }

    /**
     * 向内置条件组中增加条件
     * @param cond
     * @param repeatable 是否允许重复的col, 默认false, 即若多次添加相同col的条件, 只会保留最新的
     * @return {FastTableOption} 返回当前对象
     */
    addCond(cond, repeatable = false) {
        util.assert(Array.isArray(this.conds), '当前conds为函数类型, 不支持动态添加条件, 请在conds函数中返回所需条件!')
        const c = Cond.build(cond)
        if (repeatable === false) {
            this.removeCond(c.col)
        }
        this.conds.push(c)
        return this
    }

    /**
     * 从内置条件组中移除条件
     * @param col {string} 字段名
     * @return {FastTableOption} 返回当前对象
     */
    removeCond(col) {
        util.assert(Array.isArray(this.conds), '当前conds为函数类型, 不支持动态移除条件, 请调整conds函数返回的条件!')
        for (let i = this.conds.length - 1; i >= 0; i--) {
            if (this.conds[i].col === col) {
                this.conds.splice(i, 1)
            }
        }
        return this
    }

    /**
     * 新增行, 返回promise
     * @param fatRows
     * @returns {Promise<void>|Promise<unknown>}
     */
    _insertRows(fatRows) {
        if (fatRows.length === 0) {
            return Promise.resolve();
        }
        return new Promise((resolve, reject) => {
            const {context, beforeInsert} = this;
            const rows = fatRows.map(r => r.row);
            const editRows = fatRows.map(r => r.editRow);
            beforeInsert.call(context, {
                fatRows: fatRows,
                rows: rows,
                editRows: editRows
            }).then((postData) => {
                const {insertUrl, batchInsertUrl, insertSuccess, insertFail} = this;
                const postPromise = (postData.length === 1 ? post(insertUrl, {}, postData[0]) : post(batchInsertUrl, {}, postData))
                postPromise.then(res => {
                    resolve();
                    insertSuccess.call(context, {
                        fatRows: fatRows,
                        rows: rows,
                        editRows: editRows,
                        res: res
                    }).then(() => {
                        ElMessage.success(t('crud.operation.successInsert', {count: res}));
                    });
                }).catch(err => {
                    reject(err);
                    insertFail.call(context, {
                        fatRows: fatRows,
                        rows: rows,
                        editRows: editRows,
                        error: err
                    }).then(() => {
                        ElMessage.error('Fail:' + JSON.stringify(err));
                    });
                })
            }).catch(err => {
                reject(err);
            })
        });
    }

    /**
     * 更新行
     * @param fatRows
     * @return 返回promise, 若成功更新则resolve; 若失败或取消, 则返回reject err或用户自定义的内容
     */
    _updateRows(fatRows) {
        if (fatRows.length === 0) {
            return Promise.resolve();
        }
        return new Promise((resolve, reject) => {
            const {context, beforeUpdate} = this;
            const rows = fatRows.map(r => r.row);
            const editRows = fatRows.map(r => r.editRow);
            // TODO 根据 config 移除掉一些不需要更新的字段
            beforeUpdate.call(context, {
                fatRows: fatRows,
                rows: rows,
                editRows: editRows
            }).then((postData) => {
                const {updateUrl, batchUpdateUrl, updateSuccess, updateFail} = this;
                const postPromise = (postData.length === 1 ? post(updateUrl, {}, postData[0]) : post(batchUpdateUrl, {}, postData))
                postPromise.then(res => {
                    resolve();
                    updateSuccess.call(context, {
                        fatRows: fatRows,
                        rows: rows,
                        editRows: editRows,
                        res: res
                    }).then(() => {
                        ElMessage.success(t('crud.operation.successUpdate', {count: res}));
                    });
                }).catch(err => {
                    reject(err);
                    updateFail.call(context, {
                        fatRows: fatRows,
                        rows: rows,
                        editRows: editRows,
                        error: err
                    }).then(() => {
                        ElMessage.error('Fail:' + JSON.stringify(err));
                    });
                })
            }).catch(err => {
                reject(err);
            })
        });
    }

    /**
     * 列表查询
     * @param query 查询条件 Query类型
     * @param config {forceRefresh?: boolean, cacheSeconds?: number, scope?: any, extraConds?: Cond[], ...axiosConfig}
     * forceRefresh为true时跳过缓存读取(请求成功后仍会写缓存); cacheSeconds可覆盖this.listCacheSeconds;
     * scope透传给conds函数; extraConds为级联场景追加的条件(会覆盖同列的固定conds); 其余配置原样透传给axios
     * @return {Promise<Array>}
     */
    _list(query, config = {}) {
        const {forceRefresh = false, cacheSeconds, scope, extraConds = [], ...axiosConfig} = config
        this.getConds(scope).forEach(c => query.addCond(c)) // 内置conds添加
        extraConds.forEach(c => query.addCond(Cond.build(c), false)) // 级联条件追加, 同列覆盖内置conds
        const seconds = util.isNumber(cacheSeconds) ? cacheSeconds : this.listCacheSeconds
        // key在固定conds合并之后生成, 保证cols/conds/distinct/orders等影响结果的因素全部进入缓存key
        const key = `LIST:${this.id}:` + md5(JSON.stringify(util.sortKey(query)))
        return new Promise((resolve, reject) => {
            if (forceRefresh !== true && seconds > 0) {
                const cached = getFromSessionStorage(key)
                if (util.isArray(cached)) {
                    resolve(cached)
                    return
                }
            }
            post(this.listUrl, query.params, query.toJson(), axiosConfig).then(res => {
                if (seconds > 0) {
                    setToSessionStorage(key, res, seconds)
                }
                resolve(res)
            }).catch(err => {
                reject(err)
            })
        })
    }

    /**
     * 导出
     * @param columnConfigs
     * @param pageQuery
     * @param exportSelection 勾选导出信息
     */
    _exportData(columnConfigs, pageQuery, exportSelection = {}) {
        const {context, beforeExport, idField} = this
        const {
            enabled = false,
            rows = [],
            idField: selectionIdField = idField
        } = exportSelection
        beforeExport.call(context, {
            columns: columnConfigs,
            pageQuery: pageQuery
        }).then(() => {
            openDialog({
                component: ExportConfirm,
                context: context,
                props: {
                    columns: columnConfigs,
                    showSelected: enabled,
                    selectedCount: enabled ? rows.length : 0
                },
                dialogProps: {
                    title: `${t('crud.exports.title')}`,
                    width: '60%',
                    okClose: false,
                    handleOk: ({columns, scope = 'page'}) => {
                        const {request, hasUnsavedRows} = buildExportRequest(
                            scope,
                            columns,
                            rows,
                            selectionIdField
                        )
                        if (scope === 'selected' && hasUnsavedRows) {
                            ElMessage.warning(t('crud.exports.exportSelectedUnsaved'))
                            return
                        }
                        if (scope === 'selected' && request.selectedIds.length === 0) {
                            return
                        }
                        // 导出数据
                        const {title, exportUrl, exportSuccess, exportFail} = this;
                        post(exportUrl, pageQuery.params, {
                            ...request, // 勾选导出额外包含selectedIds、idField
                            pageQuery: pageQuery
                        }, {
                            responseType: 'blob'
                        }).then((data) => {
                            const url = window.URL.createObjectURL(data);
                            const link = document.createElement('a')
                            link.href = url;
                            const dateStr = util.dateFormat(new Date(), 'YYYYMMDDHHmmssSSS')
                            link.setAttribute('download', `${title ? title : 'download'}_${dateStr}.xlsx`)
                            document.body.appendChild(link)
                            link.click()
                            link.remove()
                            exportSuccess.call(context, {
                                columns: columnConfigs,
                                pageQuery: pageQuery,
                                data: data
                            })
                        }).catch((err) => {
                            exportFail.call(context, {
                                columns: columnConfigs,
                                pageQuery: pageQuery,
                                error: err
                            }).then(() => {
                                ElMessage.error('Fail:' + err.message)
                            })
                        })
                    },
                    // handleCancel: (who) => {
                    // console.log(`你取消了下载..${who}触发cancel`)
                    // }
                }
            }).then(() => {
                // do nothing, dialog props中配置了handleOk
            }).catch(() => {
                // do nothing
            })
        })
    }

    /**
     * 导入数据。打开导入弹窗, 弹窗内可拖拽excel文件, 并支持下载导入模板(复用导出接口)
     * @param columns 导入列配置(由buildParamForImport构建)
     * @param pageQuery 分页查询对象(用于构建参数及下载模板)
     */
    _importData(columns, pageQuery) {
        const {context, beforeImport, importSuccess, importFail, importExtra} = this;
        Promise.resolve(beforeImport.call(context, {columns, pageQuery})).then(() => {
            const extra = util.isFunction(importExtra)
                ? (importExtra.call(context, {columns, pageQuery}) || {})
                : (importExtra || {});
            openDialog({
                component: ImportConfirm,
                context: context,
                props: {
                    columns: columns,
                    importUrl: this.importUrl,
                    extra: extra,
                    templateDownload: () => this._downloadImportTemplate(columns, pageQuery),
                    onFail: (payload) => {
                        importFail.call(context, {
                            columns: columns,
                            pageQuery: pageQuery,
                            result: payload?.result,
                            error: payload?.error
                        })
                    }
                },
                dialogProps: {
                    title: `${t('crud.imports.title')}`,
                    width: '666px',
                    'close-on-click-modal': false
                }
            }).then((result) => {
                importSuccess.call(context, {columns: columns, pageQuery: pageQuery, result: result})
                this.ref?.pageLoad?.()
            }).catch(() => {
                // 用户取消或未发起导入
            })
        }).catch((err) => {
            importFail.call(context, {columns: columns, pageQuery: pageQuery, error: err})
        })
    }

    /**
     * 下载导入模板。借助已有导出接口(template=true)实现, 仅输出可导入列的表头(含下拉校验等)
     * @param columns 导入列配置(由buildParamForImport构建)
     * @param pageQuery 分页查询对象
     */
    _downloadImportTemplate(columns, pageQuery) {
        const {title, exportUrl, baseUrl} = this;
        post(exportUrl, pageQuery?.params, {
            columns: columns,
            all: true,
            template: true, // true-下载空模板, 仅输出表头
            pageQuery: pageQuery
        }, {
            responseType: 'blob'
        }).then((data) => {
            const url = window.URL.createObjectURL(data);
            const link = document.createElement('a')
            link.href = url;
            const dateStr = util.dateFormat(new Date(), 'YYYYMMDDHHmmssSSS')
            const baseNameFromUrl = util.extractBaseNameFromUrl(baseUrl)
            const fileBaseName = title || baseNameFromUrl || 'import'
            link.setAttribute('download', `${fileBaseName}_template_${dateStr}.xlsx`)
            document.body.appendChild(link)
            link.click()
            link.remove()
            ElMessage.success(t('crud.imports.downloadTemplateSuccess'))
        }).catch(() => {
            ElMessage.error(t('crud.imports.downloadTemplateFail'))
        })
    }

    /**
     * 存在性判断
     */
    _exist(conds = []) {
        if (util.isEmpty(conds)) {
            return Promise.resolve()
        }
        const {existsUrl} = this
        return new Promise((resolve, reject) => {
            post(existsUrl, {}, conds).then(result => {
                resolve(result)
            }).catch(err => {
                reject(err)
            })
        })
    }

    /**
     * 利用/list接口构造选项列表数据
     * @param query
     * @param valKey
     * @param labelKey
     * @param forceRefresh 是否强制刷新，若true则跳过缓存
     * @param pickMap 需要随选项一并返回的字段映射。仅将pickMap的key(选项源数据字段)追加到查询列, 并保留在选项对象上, 供pickMap赋值使用
     * @param config 透传给_list的附加配置, 支持scope与extraConds, 用于行内级联场景
     * @return {Promise<*>}
     */
    _buildSelectOptions(query, valKey, labelKey, forceRefresh = false, pickMap = null, config = {}) {
        // pickMap的key是选项源数据中的字段, 需要追加到查询cols, 否则后端不会返回该字段
        const pickKeys = util.isObject(pickMap) ? Object.keys(pickMap) : []
        if (pickKeys.length > 0) {
            const cols = new Set(query.cols || [])
            pickKeys.forEach(key => cols.add(key))
            query.setCols([...cols])
        }
        // 响应级缓存由_list统一管理, 缓存时长取this.listCacheSeconds(默认10秒)
        return this._list(query, {forceRefresh, ...config}).then(res => {
            return res.filter(item => util.isObject(item)).map(item => {
                const obj = {}
                obj[valKey] = item[valKey]
                obj[labelKey] = item[labelKey]
                pickKeys.forEach(key => {
                    obj[key] = item[key]
                })
                return obj
            })
        })
    }
}

export default FastTableOption
