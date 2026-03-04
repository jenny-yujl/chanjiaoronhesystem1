
import http from 'http';

const options = {
  hostname: 'localhost',
  port: 8081,
  path: '/api/templates',
  method: 'GET',
  headers: {
    'Cookie': '_SKILLBOX_SID_DEV=12345678'
  }
};

function doRequest(options, data) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch (e) {
          resolve({ data: [] });
        }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function main() {
  try {
    const res = await doRequest(options);
    const templates = Array.isArray(res) ? res : (res.data || []);
    console.log('Total templates:', templates.length);
    const comm = templates.filter(t => t.type === 'community');
    console.log('Community templates:', comm.length);
    console.log('Community templates details:', JSON.stringify(comm, null, 2));

    if (comm.length === 0) {
      console.log('No community templates found. Creating one...');
      const createOptions = {
        ...options,
        path: '/api/templates',
        method: 'POST',
        headers: {
          ...options.headers,
          'Content-Type': 'application/json'
        }
      };
      
      const newTemplate = JSON.stringify({
        name: '共同体模板',
        type: 'community',
        status: 'active',
        config: JSON.stringify({ modules: [] })
      });
      
      await doRequest(createOptions, newTemplate);
      console.log('Created successfully.');
    } else {
      console.log('Community template already exists. ID:', comm[0].id);
    }
  } catch (err) {
    console.error('Error:', err);
  }
}

main();
