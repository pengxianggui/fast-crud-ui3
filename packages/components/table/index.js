import FastTable from './src/table.vue'
import FastTableDateFilter from '../table-column-date-picker/fast-table-date-filter.js'

FastTable.install = (app) => {
    app.component(FastTable.name, FastTable)
    app.component(FastTableDateFilter.name, FastTableDateFilter)
}

export default FastTable
