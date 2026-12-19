import {easyOptParse, isUndefined, merge, splitCommaValues, ternary} from "../../util/util";
import Opt from "../../model/opt.js";
import { t } from '../../i18n/index.js'

const defaultQueryConfig = {
    component: 'el-input',
    opt: Opt.LIKE,
    val: null, // 默认值
    props: {
        clearable: true
    },
    condMapFn: (cond) => {
        const operators = {
            '^!=': {
                opt: Opt.NE,
                valExtract: (cond) => cond.val.substring(2)
            },
            '^=': {
                opt: Opt.EQ,
                valExtract: (cond) => cond.val.substring(1)
            },
            '^~': {
                opt: Opt.NLIKE,
                valExtract: (cond) => cond.val.substring(1)
            },
            '^\\*': {
                opt: Opt.LLIKE,
                valExtract: (cond) => cond.val.substring(1)
            },
            '\\*$': {
                opt: Opt.RLIKE,
                valExtract: (cond) => cond.val.substring(0, cond.val.length - 1)
            }
        }
        easyOptParse(cond, operators)
        // 输入值含英文逗号时转换为 IN 条件, 如: 1,2,3 => in ['1','2','3']
        if (cond.opt === Opt.LIKE || cond.opt === Opt.EQ) {
            const values = splitCommaValues(cond.val)
            if (values) {
                cond.opt = Opt.IN
                cond.val = values
            }
        }
        return [cond]
    }
}
const defaultEditConfig = {
    component: 'el-input',
    val: null,
    props: {
        type: 'textarea',
        rows: 1,
        class: 'fc-table-inline-edit-component',
        editable: true,
        rules: []
    }
}
export default {
    query: (config, type) => {
        let val = defaultQueryConfig.val;
        const {props: {defaultVal, ...validProps} = {}} = config
        if (type === 'quick') {
            val = ternary(isUndefined(defaultVal), val, defaultVal);
        }
        config.val = val;
        config.props = validProps;
        return merge(config, defaultQueryConfig, true, false)
    },
    edit: (config, type) => {
        const {label, props = {}} = config;
        const {defaultVal, rules = [], ...validProps} = props;
        // 如果含有值不为false的required属性, 则将其转换为rules规则添加到props中
        if (validProps.hasOwnProperty('required') && validProps.required !== false) {
            rules.push({required: true, message: `${t('crud.form.required')}: ${label}`})
        }
        config.val = ternary(isUndefined(defaultVal), defaultEditConfig.val, defaultVal);
        config.props = {
            ...validProps,
            rules: rules
        }
        return merge(config, defaultEditConfig, true, false);
    }

}
