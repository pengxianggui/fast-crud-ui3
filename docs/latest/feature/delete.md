# 删除

FastCrud默认会选中表格的第一行，可通过点选选中其它行。

非多选勾选时，点击删除按钮删除的是选中的行:
![img_12](https://pengxg-note.oss-cn-shanghai.aliyuncs.com/halo/img_12.png)

而当多选勾选时，删除按钮删除的是勾选的行(批量删除)：
![img_13](https://pengxg-note.oss-cn-shanghai.aliyuncs.com/halo/img_13.png)

## 确认弹窗的单元格展示

删除确认弹窗会自动复用列上定义的 `default` / `normal` 展示插槽(优先级 `default` > `normal`),
所以自定义渲染的列在弹窗里与表格中保持一致, 不需要为确认弹窗重复写模板。

以产品主图为例, 表格里定义一次即可, 删除确认弹窗中同样显示图片而不是图片地址:

```html
<fast-table-column prop="mainImgUrl" label="产品主图" :filter="false" :editable="false">
  <template #default="{ row }">
    <el-image :src="row.row.mainImgUrl" fit="cover" style="width:48px;height:48px"/>
  </template>
</fast-table-column>
```

:::tip

1. 没有使用自定义展示插槽的列, 弹窗中仍然按组件默认方式展示, 视觉与之前一致。
2. 操作列没有 `prop`, 不会进入确认弹窗, 因此操作按钮不会出现在弹窗里。
3. 其它列如果插槽里放了按钮、超链接, 弹窗也会复用这些内容, 请尽量把操作类内容放到操作列。
   :::
