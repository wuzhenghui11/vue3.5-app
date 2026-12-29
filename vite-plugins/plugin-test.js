export const pluginTest = () => {
  return {
    name: 'vue-pluginTest',
    transform(code, id) {
      if (!/vue&type=plugin-test/.test(id)) {
        return
      }
      // console.log(id, 11)
      // console.log(code.trim(), '22')
      return `export default Comp => {
        Comp.pluginTest123 = ${code}
      }`
    },
  };
}
