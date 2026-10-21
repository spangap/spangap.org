// The /project-state/ page: every open issue and pull request in the
// organisations listed below, fetched from GitHub's search API by the browser.
// One unauthenticated request covers all organisations and every repository
// in them, present or future; the endpoint answers with CORS headers and
// allows ten calls a minute per address.
(function(){
  var ORGS=["spangap","reticulous","sim-mesh"];
  var EXCERPT=180;

  var summary=document.getElementById("state-summary");
  var table=document.getElementById("state-table");
  var tbody=table.tBodies[0];

  function searchUrl(page){
    var q=ORGS.map(function(o){return "org:"+o}).join("+")+"+state:open+archived:false";
    return "https://api.github.com/search/issues?q="+q+"&sort=created&order=asc&per_page=100&page="+page;
  }

  function fetchAll(page,acc){
    return fetch(searchUrl(page),{headers:{Accept:"application/vnd.github+json"}}).then(function(res){
      if(!res.ok){
        var reset=res.headers.get("x-ratelimit-reset");
        if((res.status===403||res.status===429)&&reset){
          var at=new Date(reset*1000);
          throw new Error("GitHub is rate-limiting this address; try again after "+at.toLocaleTimeString()+".");
        }
        throw new Error("GitHub answered "+res.status+" "+res.statusText+".");
      }
      return res.json();
    }).then(function(data){
      acc=acc.concat(data.items||[]);
      if(acc.length<data.total_count&&(data.items||[]).length===100&&page<10)return fetchAll(page+1,acc);
      return acc;
    });
  }

  function age(iso){
    var ms=Date.now()-new Date(iso).getTime();
    var d=Math.floor(ms/86400000);
    if(d<1){var h=Math.floor(ms/3600000);return h<1?"under an hour":h+(h===1?" hour":" hours")}
    if(d<14)return d+(d===1?" day":" days");
    if(d<60){var w=Math.floor(d/7);return w+" weeks"}
    if(d<365){var m=Math.floor(d/30);return m+" months"}
    var y=Math.floor(d/365),rm=Math.floor((d%365)/30);
    return y+(y===1?" year":" years")+(rm?" "+rm+(rm===1?" month":" months"):"");
  }

  function excerpt(body){
    if(!body)return "";
    var t=body
      .replace(/<!--[\s\S]*?-->/g," ")
      .replace(/```[\s\S]*?```/g," ")
      .replace(/`([^`]*)`/g,"$1")
      .replace(/!\[[^\]]*\]\([^)]*\)/g," ")
      .replace(/\[([^\]]*)\]\([^)]*\)/g,"$1")
      .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm,"")
      .replace(/[*_~]{1,3}([^*_~]+)[*_~]{1,3}/g,"$1")
      .replace(/\s+/g," ")
      .trim();
    if(t.length>EXCERPT)t=t.slice(0,EXCERPT).replace(/\s+\S*$/,"")+"…";
    return t;
  }

  function el(tag,cls,text){
    var e=document.createElement(tag);
    if(cls)e.className=cls;
    if(text!=null)e.textContent=text;
    return e;
  }
  function link(href,text,cls){
    var a=el("a",cls,text);a.href=href;return a;
  }
  // Only ever link into github.com. Anything else that turns up in a URL
  // field is dropped rather than rendered as a link.
  function githubUrl(u){
    return typeof u==="string"&&u.indexOf("https://github.com/")===0?u:null;
  }
  function linkOrText(href,text,cls){
    var ok=githubUrl(href);
    return ok?link(ok,text,cls):el("span",cls,text);
  }

  function render(items){
    var issues=0,prs=0,repos={};
    items.forEach(function(it){
      var full=it.repository_url.replace(/^.*\/repos\//,"");
      var org=full.split("/")[0],repo=full.split("/")[1];
      var isPr=!!it.pull_request;
      if(isPr)prs++;else issues++;
      repos[full]=true;

      var tr=document.createElement("tr");

      var tdAge=el("td","age",age(it.created_at));
      tdAge.title="Opened "+new Date(it.created_at).toLocaleDateString();
      tr.appendChild(tdAge);

      var tdRepo=el("td","repo");
      tdRepo.appendChild(link("https://github.com/"+full,repo));
      tdRepo.appendChild(el("small",null,org));
      tr.appendChild(tdRepo);

      var tdWhat=el("td","what");
      var kind=el("span","kind"+(isPr?" pr":"")+(it.draft?" draft":""),isPr?(it.draft?"draft PR":"PR"):"issue");
      tdWhat.appendChild(kind);
      tdWhat.appendChild(linkOrText(it.html_url,it.title));
      tdWhat.appendChild(el("span","num"," #"+it.number));
      var ex=excerpt(it.body);
      if(ex)tdWhat.appendChild(el("span","excerpt",ex));
      tr.appendChild(tdWhat);

      var tdWho=el("td","who");
      tdWho.appendChild(linkOrText(it.user&&it.user.html_url,it.user?it.user.login:"?"));
      tr.appendChild(tdWho);

      tbody.appendChild(tr);
    });

    var n=Object.keys(repos).length;
    if(!items.length){
      summary.textContent="Nothing is open. Every issue and pull request in all three organisations is closed.";
      return;
    }
    summary.innerHTML="";
    summary.appendChild(el("b",null,issues+(issues===1?" issue":" issues")));
    summary.appendChild(document.createTextNode(" and "));
    summary.appendChild(el("b",null,prs+(prs===1?" pull request":" pull requests")));
    summary.appendChild(document.createTextNode(" open across "+n+(n===1?" repository":" repositories")+", as of "+new Date().toLocaleTimeString()+"."));
    table.hidden=false;
  }

  fetchAll(1,[]).then(render).catch(function(err){
    summary.className="state-summary state-error";
    summary.textContent="Could not load the list: "+err.message;
  });
})();
