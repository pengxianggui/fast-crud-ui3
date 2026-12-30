# 查询

`FastCrud`支持多种形式的复合式查询，按照呈现方式不同，我将其分为以下几种：

- 简筛
- 动筛
- 快筛
- 存筛

:::tip
简筛、快筛中的输入类筛选控件支持按回车直接触发搜索（输入法组合输入过程中按回车确认候选词不会触发）。
:::

## 简筛

“简筛”是“简单筛选”的缩写。在页面呈现上，组件渲染区域很小很简单，所以称之为“简筛”

![img_1](https://pengxg-note.oss-cn-shanghai.aliyuncs.com/halo/img_1.png)

默认情况下，所有属性表格列，都可在简筛区的属性下拉中出现，用户可针对指定字段进行筛选过滤。
字段名下拉会按当前选中字段名自适应宽度，并限制在 `60px ~ 220px`；下拉弹层则按选项内容独立展开。

**FastCrud会自动根据列组件(`FastTableColumn*`)，渲染筛选组件。**

例如针对"创建时间"(列组件使用的是`FastTableColumnDatePicker`)， 则FastCrud会自动渲染DatePicker时间区间组件:

![img_2](https://pengxg-note.oss-cn-shanghai.aliyuncs.com/halo/img_2.png)

日期筛选默认仍使用原始时间区间。点击筛选项旁的时钟图标后，可以输入 `<2h`、`<5m` 等相对时间表达式，
也可以直接选择日期控件侧边栏中的 Recent 快捷项。

相对时间表达式以查询时刻为终点向前滚动，支持的格式为 `<正整数单位`：

- `m`：分钟，例如 `<5m`
- `h`：小时，例如 `<2h`
- `d`：天，例如 `<1d`
- `w`：周，例如 `<1w`
- `M`：自然月，例如 `<1M`
- `y`：自然年，例如 `<1y`

单位为大小写敏感，`m` 表示分钟，`M` 表示月。存筛会将相对条件保存为
`{col: 'createTime', opt: '<', val: '1h'}`，加载和请求时再解析为当前时间区间；旧版 `<=` 相对存筛和绝对区间存筛保持兼容。

针对“性别”字段(列组件使用的是`FastTableColumnSelect`)，则FastCrud会自动渲染下拉组件:

![img_3](https://pengxg-note.oss-cn-shanghai.aliyuncs.com/halo/img_3.png)

其它相应列同理。

对于一些简单的数据表，“简筛”功能基本能满足需求，**还能保持页面的“美观”与“简洁“**。

:::tip
但简筛局限性很明显，考虑以下情况：

1. 当需要同时筛选【姓名】和【创建时间】区间时
2. 筛选年龄大于18且小于50的记录

简筛同时只能针对一个属性进行过滤，上述显然无法满足。这时”动筛“就能发挥其作用。
:::

## 动筛

”动筛“是”动态筛选“的缩写, 顾名思义, 筛选项是可以动态添加和删除的。通过点击表头列，激活动筛面板：
![img_4](https://pengxg-note.oss-cn-shanghai.aliyuncs.com/halo/img_4.png)

在动筛面板中，你可以针对当前字段设置排序、进行过滤筛选 以及空值查询/非空查询，此外还能查询数据库表中此字段的值(
distinct去重)。
> 还可勾选distinct值，进行in条件筛选

输入过滤条件:
![img_5](https://pengxg-note.oss-cn-shanghai.aliyuncs.com/halo/img_5.png)

点击确认:
![img_6](https://pengxg-note.oss-cn-shanghai.aliyuncs.com/halo/img_6.png)

同理, 再追加一个<50的动筛项:
![img.png](https://pengxg-note.oss-cn-shanghai.aliyuncs.com/halo/img_7.png)

如此便实现了 `18 < age < 50`的筛选目标。
:::tip

1. 鼠标移动到动筛项上, 还可以针对动筛项进行二次编辑调整，并临时启/禁用。
2. 筛选时输入框支持的语法小技巧见当前章节最后部分——筛选输入框之语法彩蛋

:::

动筛功能强大且灵活，几乎可以满足绝大多数针对单字段的筛选需求。缺点是触达路径相对较长(有时我们希望用户能少点几次)
。这时就需要快筛配合。

### 动筛与地址栏条件透传

`FastTableOption.urlFilter` 默认开启。首次挂载时，表格将有效的 URL 参数转为动筛，随即从地址栏移除这些参数。要分享带筛选条件的链接，请使用原始地址。设置 [`urlFilter: false`](../advance/fast-table-option.md#urlfilter) 可关闭读取和清理。

比较符使用与 `Opt` 键名一致的小写别名：

```text
/order?type=1
/order?age.ge=18&age.lt=50
/order?name.like=张
/order?deleted.null=1
/order?createTime=2026-01-01
/order?createTime=<1d
/order?createTime.lt=1d
```

- 裸值默认按 `=` 处理。
- `eq/ne/gt/ge/lt/le/like/llike/rlike/nlike/null/nnull/empty/nempty` 为支持的别名。
- URL 暂不支持 `in/nin/btw/between` 多值条件；但输入列的值含英文逗号时会自动转为 `in`，例如 `/order?name=1,2`。
- 仅在首次挂载时读取；动筛中的任何操作都不会回写地址栏。
- URL 条件优先于筛选缓存。
- 非法条件（字段不存在、列不支持动筛、比较符或值非法等）会被忽略，不影响表格正常加载。
- 只透传动筛，不同步分页、排序、快筛、简筛、存筛。

## 快筛

“快筛”是“快速筛选”的缩写，顾名思义，就是非常快，筛选项直接呈现出来，无需像“简筛”那样切换要筛选的字段，更无需像“动筛”那样点多次。

快筛需要开发者声明某列支持快筛，通过给列组件添加`quick-filter` 实现：

```vue

<fast-table-column prop="name" label="姓名" :quick-filter="true"/>
```

如此，FastCrud会自动在顶部直接呈现【姓名】的筛选输入项：
![img_8](https://pengxg-note.oss-cn-shanghai.aliyuncs.com/halo/img_8.png)

快筛功能跟一般常见的筛选功能交互形式相同，**其最大缺点就是当筛选字段较多时，顶部的筛选面板就占了页面极大部分**。

但有时，它仍不可或缺，尤其是当需要自定义筛选项时，例如：

1. 一个输入框，同时根据【姓名】和【介绍】等多个字段进行筛选；
2. 需要一个筛选项，跟当前列字段无关；

这时就需要开发者简单二开(具体内容详见[FastTable](/latest/comp/fast-table)章节)。

## 存筛

“存筛”是“已保存的筛选”的缩写。

有时，我们常常需要针对多个筛选项作为一个组合，这个组合有一个特定的业务含义。例如：业务上将年龄大于18岁的男同学
视为“壮丁”，业务常常需要查询所有“壮丁”，这个动作太频繁，频繁到每次要输入两个选项太麻烦，这时就可以利用“存筛”，将这两个筛选项(
包括值)归为一组， 存下来，命名为“壮丁” ，用户可直接选择“壮丁”，急速筛选出结果。

存筛下拉中的“另存为”会将当前快筛、简筛、动筛以及已选存筛中的有效条件自动带入自定义组合，
输入组合名后即可保存；还可以填写不超过100字的描述作为备注，鼠标悬停在存筛项或已回显的存筛按钮上时会通过 `title` 显示描述。
固定 `conds`、`condExtra` 等业务范围不会被复制到个人存筛中。

:::warning
存筛目前内置了根据创建时间的筛选(当天、当周、当月)，需要配置创建时间字段(告诉FastCrud哪个字段是创建时间字段), 具体参见[FastTable](/latest/comp/fast-table)章节。
:::

![img_9](https://pengxg-note.oss-cn-shanghai.aliyuncs.com/halo/img_9.png)

## 文本输入框筛选之语法彩蛋

请看以下例子:

- `=曹操`： 精确匹配
- `~曹操`： 排除
- `!=曹操`：精确排除
- `*操`: 以"操"结尾(`1.5.2+`)
- `曹*`: 以"曹"开头(`1.5.2+`)
- `1,2,3`： 输入列（`FastTableColumn`、`FastTableColumnInput`、`FastTableColumnTextarea`）的值含英文逗号时转为 `in`，等价于 `in ['1','2','3']`。简筛、快筛、动筛均有效；`!=`、`~`、`*` 等前缀语法仍保持原语义。

当列组件为`FastTableColumnNumber`时，还支持:

- `>18`： 大于
- `>=18`： 大于等于
- `<50`： 小于
- `<=50`：小于等于
