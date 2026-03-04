import request from '@/utils/request'

export function login(params) {
  return request({
    url: '/api/passport/doLogin',
    method: 'get',
    params
  })
}
export function logout(params) {
  return request({
    url: '/api/passport/doLogout',
    method: 'get',
    params
  })
}

//注册
export function reg(params) {
  return request({
    url: '/api/passport/doReg',
    method: 'get',
    params
  })
}
//切换机构
export function changeOrg(params) {
  return request({
    url: '/api/passport/changeOrg',
    method: 'get',
    params
  })
}

export function getUserInfo(params) {
  return request({
    url: '/api/passport/getUserInfo',
    method: 'get',
    params
  })
}

export function toPersonal(params) {
  return request({
    url: '/api/passport/toPersonal',
    method: 'get',
    params
  })
}

export function getUserGroupList(params) {
  return request({
    url: baseUrl.UC_BASE_URL + '/api/Users/getUserGroupList',
    method: 'get',
    params
  })
}


export function regBranch(params) {
  return request({
    url: '/api/passport/regBranch',
    method: 'get',
    params
  })
}

