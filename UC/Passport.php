<?php

namespace app\api\controller;

use skillbox\common\lib\BaseController;
use app\common\lib\Auth;
use stdClass;
use think\Request;
use skillbox\common\lib\UCenterApi;


class Passport extends BaseController
{
    public function doLogin(Request $request)
    {
        return $this->json($this->getUcUrl('login', $request->get('redirect_uri')));
    }

    public function doJoinBranch(Request $request)
    {
        return $this->json($this->getUcUrl('join_branch', $request->get('redirect_uri'), $request->param()));
    }

    public function doLogout(Request $request)
    {
        session("user", null);
        session("ignoreVipUpgrade", null);
        return $this->json($this->getUcUrl('logout', $request->get('redirect_uri')));
    }

    public function doRmToken()
    {
        session("user", null);
        $url = UCenterApi::getUcSettings('UC_BASE_URL') . '/api/Oauth2/rmtoken';
        return $this->json($url);
    }

    //跳转用户中心注册
    public function doReg(Request $request)
    {
        return $this->json($this->getUcUrl('reg', $request->param('redirect_uri')));
    }

    //跳转用户中心分支切换
    public function changeOrg(Request $request)
    {
        return $this->json($this->getUcUrl('login_branch_common', $request->param('redirect_uri')));
    }

    //跳转用户中心分支创建或加入
    public function regBranch(Request $request)
    {
        return $this->json($this->getUcUrl('reg_branch_common', $request->param('redirect_uri')));
    }

    //跳转用户中心创建
    public function createOrg(Request $request)
    {
        return $this->json($this->getUcUrl('reg_branch_common', $request->param('redirect_uri')));
    }

    //跳转个人中心
    public function toPersonal(Request $request)
    {
        return $this->json(UCenterApi::getUcSettings('UC_BASE_URL') . '/personal/home');
    }

    public function getUcUrl($action, $redirect_uri = '', $params = [])
    {
        if (empty($redirect_uri)) {
            $redirect_uri = isset($_SERVER['HTTP_REFERER']) ? $_SERVER['HTTP_REFERER'] : '*';
        }
        $data = [
            'client_id' => config('setting.OAuth.client_id'),
            'response_type' => 'code',
            'redirect_uri' => $redirect_uri,
            'scope' => 'basic',
            'state' => 'maker',
            'platform' => 'maker',
        ];
        $data['to'] = in_array($action, ['select_org_type', 'login_branch_common']) ? 'space' : 'original';
        $data = array_merge($data, $params);

        $url = UCenterApi::getUcSettings('UC_BASE_URL') . '/api/Oauth2/' . $action . '?' . http_build_query($data);
        
        return $url;
    }

    public function getUserInfo(Request $request)
    {
        $user = Auth::getBaseInfo(true);
        if (isset($user['group_info'])) {
            $user['group_info']['ignoreVipUpgrade'] = session('ignoreVipUpgrade');
        }

        return $this->json($user ?? new stdClass());
    }
}
