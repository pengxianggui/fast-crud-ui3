# FastTableOption

FastTableOption是FastCrud自定义的类，其构造参数是一个对象类型。示例如下：

```js
import {FastTableOption} from "fast-crud-ui3";

const tableOption = new FastTableOption({
    // 在这里提供FastTable支持的丰富配置项
    module: ''
})
```

:::tip
FastTableOption必须配合[FastTable](/latest/comp/fast-table)组件使用
:::

## FastTableOption配置项

| 属性                           | 说明                                                                                | 类型                                                           | 默认值                                                                                                 |
|------------------------------|-----------------------------------------------------------------------------------|--------------------------------------------------------------|-----------------------------------------------------------------------------------------------------|
| context                      | 当前组件的引用，一般配this。否则，在钩子函数中无法正常获取当前组件数据或方法                                          | `Component`                                                  | -                                                                                                   |
| id(`1.5.2+`)                 | 表格id,应当保证同站点唯一。此值将用于`FastTable`在localStorage中存储某些数据时标识唯一性                         | `String`                                                     | `${baseUrl}`                                                                                        |
| title                        | 表格标题名。配置后将显示在表格上方                                                                 | `String`                                                     | -                                                                                                   |
| showTitle(`1.5.9+`)          | 是否显示表格标题(也得title有值)                                                               | `Boolean`/`Function<() => Boolean>`                          | `true`                                                                                              |
| module                       | 模块，也即后端接口的根path。(`@deprecate 1.6`, 使用baseUrl代替)                                   | `String`                                                     | -                                                                                                   |
| baseUrl(`1.5.2+`)            | 其它接口url的根path                                                                     | `String`                                                     | `${module}`                                                                                         |
| pageUrl                      | 分页接口地址。如需自定义则配置                                                                   | `String`                                                     | `${baseUrl}/page`                                                                                   |
| listUrl                      | 列表接口地址。如需自定义则配置                                                                   | `String`                                                     | `${baseUrl}/list`                                                                                   |
| insertUrl                    | 新增接口地址。如需自定义则配置                                                                   | `String`                                                     | `${baseUrl}/insert`                                                                                 |
| batchInsertUrl               | 批量新增接口地址。如需自定义则配置                                                                 | `String`                                                     | `${baseUrl}/insert/batch`                                                                           |
| updateUrl                    | 更新接口地址。如需自定义则配置                                                                   | `String`                                                     | `${baseUrl}/update`                                                                                 |
| batchUpdateUrl               | 批量更新接口地址。如需自定义则配置                                                                 | `String`                                                     | `${baseUrl}/update/batch`                                                                           |
| deleteUrl                    | 删除接口地址。如需自定义则配置                                                                   | `String`                                                     | `${baseUrl}/delete`                                                                                 |
| batchDeleteUrl               | 批量删除接口地址。如需自定义则配置                                                                 | `String`                                                     | `${baseUrl}/delete/batch`                                                                           |
| uploadUrl                    | 上传接口地址。如需自定义则配置                                                                   | `String`                                                     | `${baseUrl}/upload`                                                                                 |
| exportUrl                    | 导出接口地址。如需自定义则配置                                                                   | `String`                                                     | `${baseUrl}/export`                                                                                 |
| importUrl                    | 导入接口地址(下载导入模板复用exportUrl)。如需自定义则配置                                                | `String`                                                     | `${baseUrl}/import`                                                                                 |
| existsUrl(`1.5.12+`)         | 存在性校验地址(列启用唯一性校验时会用到)。如需自定义则配置                                                    | `String`                                                     | `${baseUrl}/exists`                                                                                 |
| enableDblClickEdit           | 启用双击编辑                                                                            | `Boolean`/`Function<() => Boolean>`                          | true                                                                                                |
| enableMulti                  | 启用多选                                                                              | `Boolean`/`Function<() => Boolean>`                          | true                                                                                                |
| enableIndex(`1.5.9+`)        | 启用序号列                                                                             | `Boolean`/`Function<() => Boolean>`                          | false                                                                                               |
| enableColumnFilter           | 启用列动筛。若设置false则所有列不支持表头点击筛选                                                       | `Boolean`/`Function<() => Boolean>`                          | true                                                                                                |
| enableDistinctFilter         | 启用动筛面板中的Distinct Filter。后端未提供`/list`接口时应设为false                                          | `Boolean`/`Function<() => Boolean>`                          | true                                                                                                |
| enableFilterCache(`1.5.13+`) | 启用筛选及动态排序缓存(会话有效)                                                                  | `Boolean`/`Function<() => Boolean>`                          | true                                                                                                |
| listCacheSeconds(`1.5.35+`)  | `/list`接口响应的缓存时长(秒), 用于下拉选项等场景防止高频重复请求; 设为0可关闭缓存。缓存key会覆盖合并固定conds后的完整查询条件        | `Number`                                                     | 10                                                                                                  |
| urlFilter                    | 首次挂载时生成动筛并移除已应用的参数。详见[urlFilter](#urlfilter)                                        | `Boolean`                                                    | true                                                                                                |
| lazyLoad                     | 分页数据延迟加载。若设置true则表格渲染后不会自动加载数据，得人为触发                                              | `Boolean`/`Function<() => Boolean>`                          | false                                                                                               |
| editType                     | 双击编辑时默认的编辑形式。"inline"表示表格行内编辑, "form"表示弹窗表单                                       | `String`                                                     | inline                                                                                              |
| insertable                   | 是否可新增。若为false则关闭所有新增入口                                                            | `Boolean`/`Function<() => Boolean>`                          | true                                                                                                |
| updatable                    | 是否可更新。若为false则关闭所有更新入口                                                            | `Boolean`/`Function<() => Boolean>`                          | true                                                                                                |
| batchUpdatable               | 是否支持批量编辑。若为false则隐藏“更多 > 批量编辑”入口，仅在`updatable`为true时生效                          | `Boolean`/`Function<() => Boolean>`                          | true                                                                                                |
| deletable                    | 是否可删除。若为false则关闭所有删除入口                                                            | `Boolean`/`Function<() => Boolean>`                          | true                                                                                                |
| exportable(`1.5.12+`)        | 是否可导出。若为false则关闭导出入口                                                              | `Boolean`/`Function<() => Boolean>`                          | true                                                                                                |
| importable                   | 是否可导入。若为false则关闭导入入口(也不会出现在"下载导入模板"中)                                             | `Boolean`/`Function<() => Boolean>`                          | true                                                                                                |
| importExtra                  | 导入时额外携带的参数, 会以json字符串随导入请求提交, 后端可在beforeImport钩子中获取。例如传入`{customerId: 1}`限定导入数据归属 | `Object`/`Function<({columns, pageQuery}) => Object>`        | `{}`                                                                                                |
| idField(`1.5.12+`)           | 主键字段,默认为id(列组件配置unique时必须指定)。                                                     | `String`                                                     | `id`                                                                                                |
| createTimeField              | 创建时间字段。若配置则激活内置存筛                                                                 | `String`                                                     | -                                                                                                   |
| sortField                    | 排序字段(默认取createTimeField或idField)                                                  | `String`                                                     | `${createTimeField}、${idField}`                                                                     |
| sortDesc                     | 是否倒序                                                                              | `Boolean`                                                    | true                                                                                                |
| style                        | 表格样式。详见[style](#style)                                                            | `Object`                                                     | -                                                                                                   |
| conds(`1.5.35+`支持函数)         | 分页内置条件, 用户无法取消。详见[conds](#conds)                                                  | `Array\|Function`                                            | `[]`                                                                                                |
| condGroups(`1.5.2+`)         | 开发预置的存筛筛选组。详见[condGroups](#condgroups)                                            | `Array`                                                      | `[]`                                                                                                |
| condExtra(`1.5.12+`)         | 扩展筛选字段。详见[condExtra](#condextra)                                                  | `Object`                                                     | `{}`                                                                                                |
| moreButtons                  | "更多"下拉按钮的扩展配置。详见[moreButtons](#morebuttons)                                       | `Array`                                                      | -                                                                                                   |
| pagination                   | 分页配置。参考Element即可                                                                  | `Object`                                                     | `{layout: 'total, sizes, prev, pager, next, jumper','page-sizes': [10, 20, 50, 100, 200],size: 10}` |
| beforeReset                  | 【钩子】搜索重置前执行。返回reject则阻断重置                                                         | `Function<({query}) => Promise>`                             | `({query}) => Promise.resolve()`                                                                    |
| beforeLoad                   | 【钩子】分页请求前执行。返回reject则阻断分页请求，可针对查询条件进行扩展                                           | `Function<({query}) => Promise>`                             | `({query}) => Promise.resolve()`                                                                    |
| loadSuccess                  | 【钩子】分页请求成功后执行。可针对响应数据进行显示前的二次处理(必须resolve数据)                                      | `Function<({query, res}) => Promise>`                        | `({query, res}) => Promise.resolve(res)`                                                            |
| loadFail                     | 【钩子】分页请求失败后执行。返回reject则阻断内置错误提示                                                   | `Function<({query, error}) => Promise>`                      | `({query, error}) => Promise.resolve()`                                                             |
| beforeToInsert               | 【钩子】新增状态激活前执行。返回reject则阻断进入新增状态。可定制某些字段新增时默认值(必须返回resolve)                        | `Function<({rows}) => Promise>`                              | `({rows}) => Promise.resolve()`                                                                     |
| beforeInsert                 | 【钩子】新增保存前执行。返回reject则阻断保存提交。可实现特殊逻辑校验。                                            | `Function<({fatRows, rows, editRows}) => Promise>`           | `({fatRows, rows, editRows}) => Promise.resolve(editRows)`                                          |
| insertSuccess                | 【钩子】新增保存成功后执行。返回reject则阻断内置成功提示                                                   | `Function<({fatRows, rows, editRows, res}) => Promise>`      | `({fatRows, rows, editRows, res}) => Promise.resolve()`                                             |
| insertFail                   | 【钩子】新增保存失败后执行。返回reject则阻断内置错误提示                                                   | `Function<({fatRows, rows, editRows, error}) => Promise>`    | `({fatRows, rows, editRows, error}) => Promise.resolve()`                                           |
| beforeToUpdate               | 【钩子】更新状态激活前执行。返回reject则阻断进入编辑状态                                                   | `Function<({fatRows, rows}) => Promise>`                     | `({fatRows, rows}) => Promise.resolve()`                                                            |
| beforeUpdate                 | 【钩子】更新保存前执行。返回reject则阻断保存提交。可实现特殊逻辑校验                                             | `Function<({fatRows, rows, editRows}) => Promise>`           | `({fatRows, rows, editRows}) => Promise.resolve(editRows)`                                          |
| updateSuccess                | 【钩子】更新成功后执行。返回reject则阻断内置成功提示                                                     | `Function<({fatRows, rows, editRows, res}) => Promise>`      | `({fatRows, rows, editRows, res}) => Promise.resolve()`                                             |
| updateFail                   | 【钩子】更新失败后执行。返回reject则阻断内置失败提示                                                     | `Function<({fatRows, rows, editRows, error}) => Promise>`    | `({fatRows, rows, editRows, error}) => Promise.resolve()`                                           |
| beforeDeleteTip              | 【钩子】删除提示前执行。返回reject则阻断提示弹窗及后续操作                                                  | `Function<({fatRows, rows}) => Promise>`                     | `({fatRows, rows}) => Promise.resolve()`                                                            |
| beforeDelete                 | 【钩子】删除请求前执行。返回reject则阻断删除请求，否则必须resolve数据                                         | `Function<({fatRows, rows}) => Promise>`                     | `({fatRows, rows}) => Promise.resolve(rows)`                                                        |
| deleteSuccess                | 【钩子】删除成功后执行。返回reject则阻断内置成功提示                                                     | `Function<({fatRows, rows, res}) => Promise>`                | `({fatRows, rows, res}) => Promise.resolve()`                                                       |
| deleteFail                   | 【钩子】删除失败后执行。返回reject则阻断内置失败提示                                                     | `Function<({fatRows, rows, error}) => Promise>`              | `({fatRows, rows, error}) => Promise.resolve()`                                                     |
| beforeCancel                 | 【钩子】取消前——即退出新增或更新状态前执行。返回reject则阻断退出新增或更新状态                                       | `Function<({fatRows, rows, status}) => Promise>`             | `({fatRows, rows, status}) => Promise.resolve()`                                                    |
| beforeExport                 | 【钩子】导出请求前执行。返回reject则阻断导出                                                         | `Function<({columns, pageQuery}) => Promise>`                | `({columns, pageQuery}) => Promise.resolve()`                                                       |
| exportSuccess(`1.5.1+`)      | 【钩子】导出成功后执行                                                                       | `Function<({columns, pageQuery, data}) => Promise>`          | `({columns, pageQuery, data}) => Promise.resolve()`                                                 |
| exportFail(`1.5.1+`)         | 【钩子】导出失败后执行。返回reject则组件内置失败提示                                                     | `Function<({columns, pageQuery, data}) => Promise>`          | `({columns, pageQuery, data}) => Promise.resolve()`                                                 |
| beforeImport(`1.5.37`)       | 【钩子】导入请求前执行。返回reject则阻断导入                                                         | `Function<({columns, pageQuery}) => Promise>`                | `({columns, pageQuery}) => Promise.resolve()`                                                       |
| importSuccess(`1.5.37`)      | 【钩子】导入成功后执行(此时列表已刷新)                                                              | `Function<({columns, pageQuery, result}) => Promise>`        | `({columns, pageQuery, result}) => Promise.resolve()`                                               |
| importFail(`1.5.37`)         | 【钩子】导入失败后执行(含校验失败与请求失败), 失败明细展示在导入弹窗中                                             | `Function<({columns, pageQuery, result, error}) => Promise>` | `({columns, pageQuery, result, error}) => Promise.resolve()`                                        |
| render                       | 渲染函数。用于渲染FastTable子组件                                                             | `Function<() => []>`                                         | `() => []`                                                                                          |

> 动筛面板中的 Distinct Filter 依赖后端 `/list` 接口。若后端未提供该接口，请配置
> `enableDistinctFilter: false`，面板将隐藏 Distinct Filter 区域。

### urlFilter

地址栏条件透传开关，类型为 `Boolean`，默认 `true`。首次挂载时，表格会将有效参数转为动筛，并替换当前地址，不新增浏览历史记录。

例如，`id` 为输入列且 `tab` 不是筛选字段时，访问 `/order?id=1,2,3&tab=pending#detail` 会应用 `id IN (1,2,3)`，地址变为 `/order?tab=pending#detail`。复制新地址不会携带该条件。

- 只移除成功生成动筛的参数值，保留未识别或无效的值以及 hash；
- 动筛中的增删改/启停/重置不会回写地址栏；
- URL 中解析出有效动筛时，本次跳过筛选缓存恢复（URL 优先）；
- 只透传动筛，不读取分页、排序、快筛、简筛、存筛、`condExtra` 和固定 `conds`。

```js
new FastTableOption({
  urlFilter: false // 关闭地址栏读取和清理，适用于业务参数与筛选列同名的页面
})
```

读取来源：优先使用 `FastTableOption.$router`（通过 `app.use(FastCrudUI, {$router})` 注入），
其次使用组件内 `$router`；两者都不存在时读取浏览器原生地址栏（`URLSearchParams`）。

比较符使用与 [Opt](https://github.com/pengxianggui/fast-crud-ui3/blob/main/packages/model/opt.js) 键名一致的小写别名：

| 别名 | 含义 |
|---|---|
| `eq` | `=` |
| `ne` | `!=` |
| `gt` | `>` |
| `ge` | `>=` |
| `lt` | `<` |
| `le` | `<=` |
| `like` / `llike` / `rlike` / `nlike` | 模糊匹配相关 |
| `null` / `nnull` / `empty` / `nempty` | 空值相关 |

示例：

```text
/order?type=1                          // type = 1
/order?age.ge=18&age.lt=50             // 18 <= age < 50
/order?name.like=张                    // name like '%张%'
/order?deleted.null=1                  // deleted is null
/order?createTime=2026-01-01           // 日期单点
/order?createTime=<1d                  // 最近1天
/order?createTime.lt=1d                // 最近1天（等价于 ?createTime=<1d）
```

:::warning

- 裸值默认按 `=` 处理，例如 `?type=1` 表示精确匹配。
- 日期列的 `lt`/`le` 仅支持相对时长（如 `?createTime.lt=1d`），绝对值请使用裸值或 `eq`。
- URL 暂不支持多值比较符：`in`、`nin`、`btw`/`between` 会被忽略。
- 地址栏中的非法条件（字段不存在、列不支持动筛、比较符或值非法等）会被忽略并告警，不影响表格正常加载。
- 同页并发挂载的表格合并清理参数，之后挂载的表格只能读取剩余参数。
- 如果标签页自行保存路由，请同步更新保存的 `fullPath`，避免重新打开原始链接。

:::

### style

`style`是FastTableOption中定义表格“外貌”的配置项，它是一个`Object`类型，其下具体配置如下:

| 属性                                       | 说明                                                                                                                        | 类型               | 默认值         |
|------------------------------------------|---------------------------------------------------------------------------------------------------------------------------|------------------|-------------|
| flexHeight                               | 表格是否使用弹性高度。为true则自适应高度, 撑满父容器                                                                                             | `Boolean`        | false       |
| bodyRowHeight                            | 表格行高                                                                                                                      | `String`         | `50px`      |
| size                                     | 尺寸。将影响表格内所有相关控件，取值参考Element                                                                                               | `String`         | `default`   |
| formLabelWidth                           | 表单标签宽度。影响范围: 弹窗表单、快筛表单                                                                                                    | `String`         | `auto`      |
| formLayout                               | 弹窗表单的字段布局, 例如:`id,avatarUrl,name\|age\|sex,createTime`表示第一行是id和avatarUrl各占50%,第二行是name、age、sex各占33.3%, 第三行是createTime独占一行 | `String`         | -           |
| quickFilterToggle(`@remove 1.5.9`)       | 快筛项过多时，是否折叠                                                                                                               | `Boolean`        | false       |
| quickFilterToggleExceed(`@remove 1.5.9`) | quickFilterToggle为true时, 快筛项多于此值时产生"收缩/展开"                                                                                | `Number`         | 4           |
| quickFilterSpan                          | 快筛表单的布局, 表示每行几个筛选项(也就是几列),值为`auto`时表示自动调整(`1.5.18+`支持auto值)                                                               | `Number\|'auto'` | 3           |
| quickFilterGridGap(`1.5.9+`)             | 快筛表单项的间隙, 同grid布局中的gap                                                                                                    | `String`         | `10px 20px` |
| showQuickFilterBtn(`1.5.25+`)            | 快筛表单是否单独显示搜索/重置按钮                                                                                                         | `Boolean`        | `false`     |

### conds

`conds`接受一个数组，或者一个返回数组的函数(`1.5.35+`)，如下:

```js
conds: [{col: 'name', opt: '=', val: '曹操'}] // 此时opt可以省略
// 或
conds: new Cond('name', '=', '曹操') // 此时第二个参数opt不能省略
// 或 函数: 每次查询时都会调用, 可用于动态生成条件(如根据当前用户、当前时间)
// 行内编辑加载选项时, 函数会收到scope: {editRow}, 可实现"选项随当前行其它字段变化"的级联
conds: () => {
    return [{col: 'status', opt: '=', val: getCurrentStatus()}]
}
// 级联用法示例:
conds: ({editRow}) => {
    return [{col: 'customerId', opt: '=', val: editRow?.customerId}]
}
```

关于opt的取值详见[Cond](/latest/advance/cond#opt)

### condGroups

开发者可以通过此配置项预置一个或多个存筛(即筛选组)，这些存筛项目，用户无法修改和删除。`condGroups`
接受一个数组，数组中的配置项如下:
| 属性 | 说明 | 类型 | 默认值 |
|----------|----------|------------|----------------|
|label|组合名, 存筛项下拉处显示名, 应保证唯一且尽量言简意赅|`String`|-|
|description|存筛描述，鼠标悬停在存筛项或已回显按钮上时显示，最多100字|`String`|空字符串|
|conds|条件组，详见上面的[conds](#conds)|`Array`|-|
|extra(`1.5.32+`)|自定义扩展条件，详见上面的[condExtra](#condExtra)|`Array`|-|

:::warning

1. 在迭代过程中, `FastTable`可能会不断变化, 某个筛选属性可能以前有，现在没了，也记得调整此condGroups值，否则这个存筛项会被标记为不兼容，呈现禁用状态。
2. extra 不像 conds, 相同的属性可以重复, 对于同时生效的多个存筛，如果都有相同的 extra 属性定义，则后面的覆盖前面的。
   :::

### condExtra

这个配置项是用来给开发者预留的扩展搜索条件。不难发现，当前简筛、快筛、存筛、动筛，都有一个局限性：底层的基本逻辑都是基于表格列字段进行过滤的。试想，很可能你会需要一个搜索入参——它
可能不是基于当前表格某个列搜索的，甚至可能和当前表格一点关系没有。这时可以在此配置项中定义一个字段，例如:

```js
new FastTableOption({
    ...,
    condExtra: {
        keyword: null
    }
})
```

然后，在`#quickFilter`插槽(详见: [FastTable插槽](/latest/comp/fast-table#插槽))中自定义一个筛选控件,
绑定此值。而后端可以轻易地在分页接口的入参中获取此keyword值，实现其特有的逻辑。

### moreButtons

`moreButtons`是针对"更多"下拉按钮的扩展配置，这个配置项接受一个数组，数组中的配置项如下:
| 属性 | 说明 | 类型 | 默认值 |
|----------|----------|------------|----------------|
|icon|图标组件, 建议用`markRaw`处理|`Component`|-|
|label|显示名|`String`|-|
|click|点击后触发的函数回调,通过scope参数可以获取到表格中选中、勾选等数据|`Function<(scope) => void>`|-|
|showable|是否显示|`Boolean`/`Function<(scope) => Boolean>`|true|
|disable|是否禁用|`Boolean`/`Function<(scope) => Boolean>`|true|
